/* ==========================================================
   Portfolio popout galleries (projects + certifications)
   - Builds the popup itself, so no extra HTML is needed.
   - Intercepts clicks on links that point at the old pages.
     If JS fails to load, those links still work as normal.
   - Edit the PROJECTS / CERTS arrays below to add or change items.
   ========================================================== */

(function () {
  'use strict';

  /* ---------------- DATA ---------------- */

  var PROJECTS = [
    {
      title: 'AWS Multi-Region VPC Network Architecture with Transit Gateway',
      desc: 'Manually deployed a multi-region cloud network on AWS using custom VPCs, public/private subnets, NAT Gateways and security groups, with secure, scalable inter-region connectivity through Transit Gateway.',
      thumb: '/images/architectural-diagrams/2.manual-deployment/manual-fullsize-thumbnail.png',
      img:   '/images/architectural-diagrams/2.manual-deployment/manual-fullsize-thumbnail.png',
      full:  '/images/architectural-diagrams/2.manual-deployment/manual-fullsize.png',
      link:  'https://github.com/TjTrerise/Manual-Deployment-VPC-Network-Design'
    },
    {
      title: 'IaC: AWS Multi-Region VPC With Transit Gateway',
      desc: 'Automated the full lifecycle of a multi-region VPC deployment, using CloudFormation to create scalable inter-region connectivity through Transit Gateway with repeatable, consistent deployments.',
      thumb: '/images/architectural-diagrams/2.automated-deployment/iac-multi-region-vpc-thumbnail.png',
      img:   '/images/architectural-diagrams/2.automated-deployment/iac-multi-region-vpc-thumbnail.png',
      full:  '/images/architectural-diagrams/2.automated-deployment/iac-multi-region-vpc.png',
      link:  'https://github.com/TjTrerise/Automated-Deployment-VPC-Network-Design'
    },
    {
      title: 'Multi-Tier Web App on AWS',
      desc: 'Manually deployed a non-scalable 3-tier architecture using EC2, RDS, ALB and VPC. Configured IAM roles and implemented security best practices.',
      thumb: '/images/architectural-diagrams/3.manual-deployment/manual-multi-tier-web-app-thumbnail.png',
      img:   '/images/architectural-diagrams/3.manual-deployment/manual-multi-tier-web-app-thumbnail.png',
      full:  '/images/architectural-diagrams/3.manual-deployment/manual-multi-tier-web-app.png',
      link:  'https://github.com/TjTrerise/Manual-Deployment-Multi-Tier-Web-App'
    },
    {
      title: 'IaC: Multi-Tier Web App on AWS',
      desc: 'Improved the 3-tier architecture to be highly available and scalable using CloudFormation, EC2, RDS, ALB and VPC, with IAM roles and security best practices.',
      thumb: '/images/architectural-diagrams/3.automated-deployment/iac-multi-tier-web-app-thumbnail.png',
      img:   '/images/architectural-diagrams/3.automated-deployment/iac-multi-tier-web-app-thumbnail.png',
      full:  '/images/architectural-diagrams/3.automated-deployment/iac-multi-tier-web-app.png',
      link:  'https://github.com/TjTrerise/Automated-Deployment-Multi-Tier-Web-App'
    },
    {
      title: 'Secure Serverless App on AWS',
      desc: 'Built a serverless CRUD API using API Gateway, Lambda and DynamoDB, with fine-grained IAM permissions and Cognito for user authentication.',
      thumb: '/images/architectural-diagrams/4.manual-deployment/secure-serverless-crud-api-thumbnail.png',
      img:   '/images/architectural-diagrams/4.manual-deployment/secure-serverless-crud-api-thumbnail.png',
      full:  '/images/architectural-diagrams/4.manual-deployment/secure-serverless-crud-api.png',
      link:  'https://github.com/TjTrerise/Manual-Deployment-Secure-Serverless-App'
    },
    {
      title: 'Multi-Region CodePipeline: Stage 1, Pipeline Supplies',
      desc: 'Before a pipeline can deploy across regions, every region needs an artifact bucket and a key that works there. A StackSet rolls out a multi-region KMS key with a replica in each target region, plus a KMS-encrypted artifact bucket per region, all from one CloudFormation template.',
      thumb: '/images/architectural-diagrams/5.multi-region-codepipeline/multi-region-codepipeline-stage-1-thumbnail.png',
      img:   '/images/architectural-diagrams/5.multi-region-codepipeline/multi-region-codepipeline-stage-1-thumbnail.png',
      full:  '/images/architectural-diagrams/5.multi-region-codepipeline/multi-region-codepipeline-stage-1.png',
      link:  'https://github.com/TjTrerise/Multi-Region-CodePipeline'
    },
    {
      title: 'Multi-Region CodePipeline: Stage 2, Deploying to Six Regions',
      desc: 'A builder pipeline deploys the master pipeline from Git. The master pipeline lints and packages a template for each region, creates a change set in up to six regions in parallel, and in production waits for manual approval before executing them.',
      thumb: '/images/architectural-diagrams/5.multi-region-codepipeline/multi-region-codepipeline-stage-2-thumbnail.png',
      img:   '/images/architectural-diagrams/5.multi-region-codepipeline/multi-region-codepipeline-stage-2-thumbnail.png',
      full:  '/images/architectural-diagrams/5.multi-region-codepipeline/multi-region-codepipeline-stage-2.png',
      link:  'https://github.com/TjTrerise/Multi-Region-CodePipeline'
    }
  ];

  function cert(title, slug) {
    return {
      title: title,
      desc: '',
      thumb: '/certifications/certifications-photos/' + slug + '-custom.png',
      img:   '/certifications/certifications-photos/' + slug + '.png'
    };
  }

  var CERTS = [
    cert('AWS DevOps Engineer - Professional', 'devops-engineer-professional'),
    cert('AWS Solutions Architect - Professional', 'solutions-architect-professional'),
    cert('AWS Solutions Architect - Associate', 'solutions-architect'),
    cert('AWS Sys-Ops - Associate', 'sys-ops')
  ];

  /* ---------------- GALLERY BUILDER ---------------- */

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function createGallery(cfg) {
    var items = cfg.items;
    var index = 0;
    var lastFocus = null;

    // --- structure ---
    var overlay = el('div', 'pg-overlay');
    var dialog = el('div', 'pg-dialog');
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-label', cfg.heading);

    var header = el('div', 'pg-header');
    header.appendChild(el('h2', 'pg-heading', cfg.heading));
    var right = el('div', 'pg-header-right');
    var counter = el('span', 'pg-counter');
    counter.setAttribute('aria-live', 'polite');
    var closeBtn = el('button', 'pg-close', '\u00D7');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Close');
    right.appendChild(counter);
    right.appendChild(closeBtn);
    header.appendChild(right);

    var stage = el('div', 'pg-stage');
    var prevBtn = el('button', 'pg-arrow pg-prev', '\u2039');
    prevBtn.type = 'button';
    prevBtn.setAttribute('aria-label', 'Previous');
    var nextBtn = el('button', 'pg-arrow pg-next', '\u203A');
    nextBtn.type = 'button';
    nextBtn.setAttribute('aria-label', 'Next');
    var slide = el('div', 'pg-slide');
    stage.appendChild(prevBtn);
    stage.appendChild(slide);
    stage.appendChild(nextBtn);

    var thumbs = el('div', 'pg-thumbs');
    var thumbBtns = items.map(function (item, i) {
      var b = el('button', 'pg-thumb');
      b.type = 'button';
      b.setAttribute('aria-label', item.title);
      if (item.thumb) {
        var im = document.createElement('img');
        im.src = item.thumb;
        im.alt = '';
        im.loading = 'lazy';
        b.appendChild(im);
      } else {
        b.appendChild(el('span', '', item.title));
      }
      b.addEventListener('click', function () { show(i); });
      thumbs.appendChild(b);
      return b;
    });

    dialog.appendChild(header);
    dialog.appendChild(stage);
    dialog.appendChild(thumbs);
    overlay.appendChild(dialog);
    document.body.appendChild(overlay);

    // --- rendering ---
    function render() {
      var item = items[index];
      slide.innerHTML = '';

      var media = el('div', 'pg-media');
      if (item.img) {
        var img = document.createElement('img');
        img.src = item.img;
        img.alt = item.title;
        media.appendChild(img);
      } else {
        media.appendChild(el('div', 'pg-placeholder', 'No diagram for this project'));
      }
      slide.appendChild(media);

      slide.appendChild(el('h3', 'pg-title', item.title));
      if (item.desc) slide.appendChild(el('p', 'pg-desc', item.desc));

      var actions = el('div', 'pg-actions');
      if (item.link) {
        var a = el('a', 'pg-btn', 'View on GitHub \u2192');
        a.href = item.link; a.target = '_blank'; a.rel = 'noopener';
        actions.appendChild(a);
      }
      if (item.full) {
        var f = el('a', 'pg-btn pg-secondary', item.link ? 'View full diagram' : 'Open full size');
        f.href = item.full; f.target = '_blank'; f.rel = 'noopener';
        actions.appendChild(f);
      }
      if (actions.children.length) slide.appendChild(actions);

      counter.textContent = (index + 1) + ' / ' + items.length;
      thumbBtns.forEach(function (b, i) {
        if (i === index) {
          b.setAttribute('aria-current', 'true');
          b.scrollIntoView({ block: 'nearest', inline: 'center' });
        } else {
          b.removeAttribute('aria-current');
        }
      });
      stage.scrollTop = 0;
    }

    function show(i) {
      var next = (i + items.length) % items.length;
      if (next === index && slide.children.length) return;
      slide.classList.add('pg-fading');
      setTimeout(function () {
        index = next;
        render();
        slide.classList.remove('pg-fading');
      }, 120);
    }

    // --- open / close ---
    function open(startAt) {
      lastFocus = document.activeElement;
      index = typeof startAt === 'number' ? startAt : 0;
      render();
      overlay.classList.add('pg-open');
      document.body.classList.add('pg-lock');
      closeBtn.focus();
      document.addEventListener('keydown', onKey);
    }

    function close() {
      overlay.classList.remove('pg-open');
      document.body.classList.remove('pg-lock');
      document.removeEventListener('keydown', onKey);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    function onKey(e) {
      if (e.key === 'Escape') { close(); }
      else if (e.key === 'ArrowLeft') { show(index - 1); }
      else if (e.key === 'ArrowRight') { show(index + 1); }
      else if (e.key === 'Tab') {
        // simple focus trap
        var f = dialog.querySelectorAll('button, a[href]');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }

    // --- events ---
    prevBtn.addEventListener('click', function () { show(index - 1); });
    nextBtn.addEventListener('click', function () { show(index + 1); });
    closeBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });

    // swipe on touch screens
    var startX = null;
    stage.addEventListener('touchstart', function (e) { startX = e.changedTouches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) show(dx < 0 ? index + 1 : index - 1);
      startX = null;
    }, { passive: true });

    // hook up the trigger links
    document.querySelectorAll(cfg.triggerSelector).forEach(function (link) {
      link.addEventListener('click', function (e) {
        e.preventDefault();
        open(0);
      });
    });

    return { open: open, close: close };
  }

  /* ---------------- INIT ---------------- */

  function init() {
    var projectsGallery = createGallery({
      heading: 'Projects',
      items: PROJECTS,
      triggerSelector: 'a[href$="projects/projects.html"]'
    });
    var certsGallery = createGallery({
      heading: 'Certifications',
      items: CERTS,
      triggerSelector: 'a[href$="certifications/certifications.html"]'
    });

    // Featured cert links: open the popup at the cert whose image they point to
    document.addEventListener('click', function (e) {
      var link = e.target.closest('a[href^="/certifications/certifications-photos/"]');
      if (!link) return;
      var href = link.getAttribute('href');
      var i = CERTS.findIndex(function (c) { return c.img === href; });
      if (i === -1) return;          // no match: let the link open the image as normal
      e.preventDefault();
      certsGallery.open(i);
    });

    // Skill links: open the popup at the matching project
    document.addEventListener('click', function (e) {
      var link = e.target.closest('[data-project]');
      if (!link) return;
      var key = link.getAttribute('data-project');
      var i = PROJECTS.findIndex(function (p) { return p.link && p.link.indexOf(key) !== -1; });
      if (i === -1) return;          // no match: let the link go to GitHub as normal
      e.preventDefault();
      projectsGallery.open(i);
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
