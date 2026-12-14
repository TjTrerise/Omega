import json

# Regional S3 buckets
eu_west_2_bucket      = 'omega-dev-website-686010574419-eu-west-2.s3.eu-west-2.amazonaws.com'
eu_central_1_bucket   = 'omega-dev-website-686010574419-eu-central-1.s3.eu-central-1.amazonaws.com'
us_east_1_bucket      = 'omega-dev-website-686010574419-us-east-1.s3.us-east-1.amazonaws.com'
us_west_1_bucket      = 'omega-dev-website-686010574419-us-west-1.s3.us-west-1.amazonaws.com'
ap_southeast_1_bucket = 'omega-dev-website-686010574419-ap-southeast-1.s3.ap-southeast-1.amazonaws.com'
ap_northeast_1_bucket = 'omega-dev-website-686010574419-ap-northeast-1.s3.ap-northeast-1.amazonaws.com'
default_bucket        = eu_west_2_bucket

# Edge region to bucket mapping
regions_mapping = {
    'eu-west-2':      eu_west_2_bucket,
    'eu-west-1':      eu_west_2_bucket,
    'eu-central-1':   eu_central_1_bucket,
    'us-east-1':      us_east_1_bucket,
    'us-east-2':      us_east_1_bucket,
    'us-west-1':      us_west_1_bucket,
    'us-west-2':      us_west_1_bucket,
    'ap-southeast-1': ap_southeast_1_bucket,
    'ap-southeast-2': ap_southeast_1_bucket,
    'ap-northeast-1': ap_northeast_1_bucket,
    'ap-northeast-2': ap_northeast_1_bucket,
}

failover_header = 'x-origin-failover'

def lambda_handler(event, context):
    request = event['Records'][0]['cf']['request']

    origin_key = list(request['origin'].keys())[0]
    custom_headers = request['origin'][origin_key].get('customHeaders', {})

    # If failover case — don't modify, let failover origin handle it
    if origin_key != 's3' or failover_header in custom_headers:
        return request

    # Get edge region from Lambda ARN
    lambda_region = context.invoked_function_arn.split(':')[3]

    # Look up closest bucket, fall back to default
    domain_name = regions_mapping.get(lambda_region, default_bucket)

    # Update origin request object (use lambda_region for OAI compatibility)
    request['origin']['s3']['domainName'] = domain_name
    request['origin']['s3']['region'] = lambda_region
    request['headers']['host'] = [{'key': 'host', 'value': domain_name}]

    print(json.dumps({
        'event': 'origin-request-rewrite',
        'edgeRegion': lambda_region,
        'bucketDomain': domain_name,
        'uri': request['uri'],
    }))

    return request