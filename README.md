# Omega

Omega is the infrastructure and delivery pipeline behind my portfolio site, [tjtrerise.com](https://tjtrerise.com). Everything is CloudFormation: the network, the S3 bucket and CloudFront distribution that serve the site, and the CodePipeline setup that deploys all of it. A push to `dev` updates the dev site; a merge to `main` goes to production after I approve the change set.

I started it as a base for my other AWS projects, and it has been through a few versions. It used to deploy to up to six regions with multi-region KMS keys. I've since cut it back to a single region, because a static site behind CloudFront doesn't need copies of the site in several regions, and the extra regions were cost and complexity for no real benefit. The multi-region version now lives in its own repo, [Multi-Region-CodePipeline](https://github.com/TjTrerise/Multi-Region-CodePipeline), with architecture diagrams.

## What it deploys

All of the application infrastructure lives in `eu-west-2`, as nested stacks under [`cf-templates/eu-west-2/master.yml`](cf-templates/eu-west-2/master.yml):

| Stack | What's in it |
|---|---|
| `vpc.yml` | VPC (CIDR picked per region from a mapping), internet gateway, route tables, network ACL |
| `subnets.yml` | Load balancer, app, database and NAT subnets across two AZs, with an optional third AZ and optional NAT gateways |
| `gw-endpoints.yml` | S3 and DynamoDB gateway endpoints |
| `security-groups.yml` | Baseline security groups for ALBs, web, app, RDS, EFS, Lambda, endpoints and a bastion |
| `s3.yml` | Private website bucket, only readable by CloudFront |
| `cloudfront.yml` | CloudFront distribution with Origin Access Control, Route 53 alias records, and the dev login gate |

The VPC isn't used by the website yet. It's there so later projects (ALBs, containers, databases) can be added to the same stack.

## How the pipelines work

There are two pipelines in each account.

```mermaid
flowchart LR
    GH[GitHub repo]

    subgraph Builder["Builder pipeline (pipeline-builder.yml)"]
        B1[Source] --> B2[Deploy codepipeline.yml]
    end

    subgraph Deploy["Deployment pipeline (codepipeline.yml)"]
        D1[Source] --> D2["Build: cfn-lint + package"]
        D2 --> D3[Deploy CloudFormation]
        D3 --> D4["Approval (prod only)"]
        D4 --> D5["Execute change set (prod only)"]
        D5 --> D6["Sync website files + invalidate CloudFront"]
    end

    GH -- "codepipeline.yml, pipeline-params/" --> B1
    GH -- "everything else" --> D1
    B2 -. "creates and updates" .-> Deploy
```

**Builder pipeline.** This is the only part I deploy by hand. It watches `codepipeline.yml` and `pipeline-params/`, and when either changes it redeploys the deployment pipeline. That means changes to the pipeline itself go through Git like everything else.

**Deployment pipeline.** It watches everything else:

1. **Build** ([`primary-buildspec.yml`](primary-buildspec.yml)) runs `cfn-lint` over the templates, then `aws cloudformation package` to upload the nested templates and produce a single packaged template.
2. **Deploy** creates or updates the stack. In dev it applies straight away. In prod it creates a change set instead.
3. **Approval** (prod only) emails me through SNS and waits. I review the change set before anything changes.
4. **Execute** (prod only) runs the approved change set.
5. **Website** ([`secondary-buildspec.yml`](secondary-buildspec.yml)) syncs `website-files/` to the bucket and invalidates the CloudFront cache.

Both are CodePipeline V2 pipelines with file path filters on their triggers, so a website change doesn't run the builder and a pipeline change doesn't redeploy the site.

## Dev and prod

Dev and prod are separate AWS accounts. Each has its own copy of both pipelines: dev watches the `dev` branch and deploys `dev.tjtrerise.com`; prod watches `main` and deploys `tjtrerise.com`.

The dev site is private. A CloudFront Function checks for an HTTP Basic Auth header on every request before it reaches the cache. The username and password are generated in Secrets Manager by the stack, so they never appear in the repo. I looked at using a WAF with an IP allow list, but I don't have a fixed IP, and a WAF costs more than the rest of the site put together.

## Repo layout

```
cf-templates/eu-west-2/   Nested stacks for the application infrastructure
params/eu-west-2/         Stack parameters per environment (dev.json, prod.json)
website-files/eu-west-2/  The site itself (HTML, CSS, JS, images, CV)
codepipeline.yml          Deployment pipeline
pipeline-params/          Deployment pipeline parameters per environment
pipeline-builder.yml      Builder pipeline (deployed by hand, once per account)
pipeline-supplies.yml     KMS keys and buckets, only needed for multi-region mode
primary-buildspec.yml     Lint and package
secondary-buildspec.yml   Website sync and cache invalidation
```

`codepipeline.yml` still supports deploying to up to six regions (`MultiRegion: true`), using the KMS keys and artifact buckets from `pipeline-supplies.yml`. I'm not using it here any more; [Multi-Region-CodePipeline](https://github.com/TjTrerise/Multi-Region-CodePipeline) explains how that mode works and how to deploy it.

## Deploying it

You'll need:

- A GitHub connection in AWS CodeConnections, approved in the console (note the connection ID)
- A Route 53 hosted zone for your domain
- An ACM certificate in `us-east-1` for the site's domain names. CloudFront only uses certificates from `us-east-1`, even though the rest of the stack is in `eu-west-2`

Then:

1. Update `params/eu-west-2/<env>.json` (domain names, certificate ARN) and `pipeline-params/<env>.json` (repo, branch, connection ID, artifact bucket name).
2. Deploy the builder pipeline:

   ```bash
   aws cloudformation deploy \
     --region eu-west-2 \
     --stack-name omega-dev-builder \
     --template-file pipeline-builder.yml \
     --capabilities CAPABILITY_NAMED_IAM \
     --parameter-overrides \
       ApplicationName=omega Environment=dev \
       RepoOwner=<github-user> RepoName=Omega RepoBranch=dev \
       CodeStarConnection=<connection-id> \
       MainCodePipelineName=infrastructure \
       PipelineParameterFileName=dev.json \
       PipelineSNS=<email-for-notifications> CreateEmailParameter=true
   ```

3. Push to the branch. The builder creates the deployment pipeline, which then deploys the infrastructure and the site.

To get the dev site login:

```bash
aws secretsmanager get-secret-value --region eu-west-2 \
  --secret-id omega-dev-cloudfront-basic-auth \
  --query SecretString --output text
```

## Running costs

Roughly £1 to £2 a month per account, mostly the Route 53 hosted zone and the Secrets Manager secret. CloudFront, CodeBuild and CodePipeline all sit inside their free tiers at this traffic level. The NAT gateways are off by default; turning them on would be the biggest cost by far (around $32 a month each).

## Known gaps

- **IAM permissions are too broad.** The pipeline and CloudFormation roles use service-level wildcards (`s3:*`, `iam:*` and so on) on `Resource: '*'`. It made the early iterations quicker, but it isn't least privilege, and tightening these roles is next on my list.
- **No automated tests beyond `cfn-lint`.** I'd like to add `cfn-guard` rules and a smoke test against the dev site after each deploy.

## What's next

- Tighten the IAM roles
- Security headers (CSP, HSTS) through a CloudFront response headers policy
- A tools section on the site (IP checker, diff checker, subnet calculator and similar), served from the same distribution, with small Lambda functions where the browser can't do the work itself
