# 14. Proxy traffic to custom domains via Cloudflare

Date: 2026-12-01

## Status

Proposed

## Context

Earlier this year we undertook a significant piece of work to in-house the management and renewal of TLS certificates for the 'custom domains' we offer local authorities (usually at `planningservices.council.gov.uk`). See [this ticket](https://trello.com/c/8k8xg8AI), the [central PR](https://github.com/theopensystemslab/planx-new/pull/6533), and this [longer scoping doc](https://docs.google.com/document/d/1POAJjpZvhD1rEkV5GVY30YkRlvLC7NjxBLpgX476hak/edit?usp=sharing).

To paraphrase the latter, we had previously used a manual, high-touch process for managing this infrastructure, which hit hard limits as we scaled, prompting our decision to move to a modern, multi-tenant "SSL for SaaS" architecture, with renewals automated via AWS Certificate Manager (ACM). At time of writing, all custom domains bar one are migrated to this new setup.

Meanwhile, we manage our DNS records for zones `planx.dev` and `planx.uk` via Cloudflare. For A/AAAA or CNAME records defined there, it is simple to proxy all traffic via Cloudflare. In effect this means Cloudflare responds to the DNS lookup with one of its [own IPs](https://www.cloudflare.com/en-gb/ips/), and then initiates the onward connection to our origin proper.

We already route traffic via the 'orange cloud' for all our 'services', i.e. for the `api`, `hasura`, `metabase` and `sharedb` subdomains of `editor.planx.dev` and `editor.planx.uk`. These run in AWS as ECS Fargate tasks, each behind their own load balancer, which in turn will only accept traffic from Cloudflare. This was achieved in #[6430](https://github.com/theopensystemslab/planx-new/pull/6430).

However, not all domains which we control are currently proxied via Cloudflare (they are 'grey cloud'), and are therefore not subject to the [various benefits that affords](https://developers.cloudflare.com/fundamentals/concepts/how-cloudflare-works/#cloudflare-as-a-reverse-proxy) (principally 'CDN caching, WAF, bot management, and DDoS protection').

The main example here is our frontend at the `editor` subdomain on each zone, because we previously faced some difficulty with an infinite redirect loop (see [this comment](https://github.com/theopensystemslab/planx-new/pull/6430#issuecomment-4224488533)). This should no longer be an issue, because both Cloudflare zones have their [SSL/TLS mode](https://developers.cloudflare.com/ssl/origin-configuration/ssl-modes/) set to 'Full (strict)', so they always initiate https connections to our origin.

Finally, there are our custom domains, which are the real focus of this ADR. As per the [how-to](../../../doc/how-to/how-to-setup-custom-domains.md), currently we ask councils to add two DNS records, one to enable us to validate the shared ACM certificate, and another to send traffic from their custom domain to our CloudFront distribution. That is, we don't control these DNS zones, so it's not straightforward to put the custom domains behind Cloudflare.

Enter [Cloudflare for SaaS](https://blog.cloudflare.com/introducing-ssl-for-saas/), which exists to solve exactly this problem: extending Cloudflare's proxy to domains that we do not control.

In brief, this would involve registering each domain as a [custom hostname](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/domain-support/) on our own zone. The council then adds a single CNAME pointing at a target in our zone (e.g. `planningservices.editor.planx.uk`), rather than CloudFront, and Cloudflare applies all usual protections before forwarding requests to a ['fallback' origin](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/start/getting-started/#1-create-fallback-origin) that we nominate (i.e. `editor.planx.uk`).

NB. We reference production (`editor.planx.uk`) as standard for convenience - the same should hold for staging (`editor.planx.dev`).

## Decision

1. We should put the frontend behind the orange cloud. This is an easy win that is a latent result of previous work. It's also a prerequisite for (2) if we intend to lock CloudFront down to Cloudflare-only traffic (see below).

2. We should terminate TLS for custom domains at Cloudflare's edge, using custom hostnames, rather than on a shared ACM certificate attached to a dedicated CloudFront distribution. This would imply the following:
   - Councils will CNAME their hostname to our Cloudflare zone.
   - Cloudflare will issue and renew each council's 'edge' certificate.
   - Cloudflare will forward traffic to our existing editor CloudFront distribution (only after rewriting the `Host` header).

## Consequences

### Principal changes

The 'shared' and 'mining' ACM certificates, and the dedicated CloudFront distribution for custom domains, could all be (eventually) retired. The CloudFront editor distribution, backed by S3 and with the attached Lambda@Edge function, continues to serve the frontend for the main site, but also now doubles as the origin for custom domains.

|                     | Now: ACM + CloudFront                                                                       | Proposal: Cloudflare for SaaS                                                                                                |
| ------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Council DNS records | 2 CNAMEs (permanent ACM validation + routing to shared CDN)                                              | 1 CNAME to our target (if we want a zero-downtime migration, we would also require a TXT record for pre-validation, which could then be deleted) |
| Certificate         | One shared ACM cert with many SANs, manually re-issued whenever the list changes                         | One edge cert per hostname, issued and renewed independently                                                       |
| Renewal             | ACM, via the validation CNAME                                                                  | Cloudflare, via [HTTP DCV](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/security/certificate-management/issue-and-validate/validate-certificates/http/) over the routing CNAME                                                                    |
| Protection          | [AWS Shield Standard](https://docs.aws.amazon.com/waf/latest/developerguide/ddos-standard-summary.html) only (although this could be [bolstered](https://docs.aws.amazon.com/waf/latest/developerguide/ddos-advanced-summary.html))                                                                     | Our Cloudflare zone's WAF, bot management, DDoS protection, and rate limiting                                                     |
| IaC                 | The mining cert, shared cert, CN validation record, shared CDN + OAI, and overall `CloudFrontState` lifecycle | Simplified to one `cloudflare.CustomHostname` per council, and the fallback origin                                              |

### Benefits

- **Parity of protection across our platform.** Applicants reaching PlanX directly or via a council's domain would get the same protections that already front our services (the API, Hasura etc.), and we can configure this all in one place (the Cloudflare console).

- **Independent, per-council certificates.** Each council's certificate names their domain, so for example they'd see that in browser certificate details as opposed to our common name (see #[7985](https://github.com/theopensystemslab/planx-new/pull/7985)).

  We also remove the shared fate of the SAN list, which will currently fail to provision if _any_ existing council has removed its validation record in the interim.

- **Simpler setup on both sides.** Councils have to add one CNAME record only, for which the target is always the same (that is, there is nothing custom for us to communicate in each case). Cert renewal runs over the same record that carries traffic, so if the site works, renewal works.

- **Less IaC and simpler runbook.** We get some significant simplications here (to be read as if any migration work is already complete):

  - In the `certificates` layer, the mining cert, the shared cert (and related dance around retaining it on replacement and then having to manually delete it later), and the CN validation record can be retired.
  - Similarly for the shared custom-domains distribution and OAI in the `application` layer.
  - The `CloudFrontState` lifecycle, carefully managed by us, is no longer required. A domain is simply in `customDomains.ts` or not. Whether the hostname is pending or active is tracked by Cloudflare, not encoded in our IaC.
  - In terms of our high-touch processes, we escape the constraint on ordering of `certificates` and `application` deploys, the manual `update-domain-association` alias transfer, and all that jazz.

  Onboarding for a new council becomes: have the council add the CNAME, then add an entry to `customDomains.ts`, deploy `certificates` and roll out `application` (to pick up the new domain for CORS).

- **Little change to our availability profile.** Cloudflare already sits in front of our services, and PlanX doesn't work without these, so putting it in front of the static frontend changes little in terms of our dependencies.

- **Negligible cost.** We are still in the low 10s of custom domains, well within Cloudflare's 100 included hostnames, and we'd drop a CloudFront distribution.

- **No change at application-level.** Manual edits to the codebase and db, such as for `PREVIEW_ONLY_DOMAINS`, the Airbrake host mapping and `team.domain`, go on on before.

### Costs, risks and complications

- **The origin `Host` header needs to line up.**
  - By default, Cloudflare will forwards requests to the fallback origin with the council's hostname as `Host`. CloudFront routes purely on `Host` (see Appendix B of the how-to), so it would only answer if the council domain is still an alias on a distribution, with an appropriate certificate.
  - Therefore, to enable our plan as above, Cloudflare must rewrite `Host` to `editor.planx.uk`, and pass the original host on as an additional header (e.g. `X-Original-Host`).
  - The best option to manage this would to do host overrides via [Origin Rules](https://developers.cloudflare.com/rules/origin-rules/features), but this is an [Enterprise-only feature](https://developers.cloudflare.com/rules/origin-rules/#availability), so we may have to consider upgrading or construct a workaround using a Worker or Snippet (not scoped here).

- **The link previews need to adjust for this.** `flow_link_preview.js` (Lambda@Edge) uses `request.headers.host` to detect custom domains, look up the team, and build the preview's URL. If we're rewriting `Host` and keeping the original in a separate header, the Lambda must read that header first.

- **Migration for existing councils: another round of DNS changes.**
  - As part of implementing this plan, at minimum we'd need to work through all ~30 live custom domains and ask the respective councils to repoint their routing CNAME.
  - If we want to guarantee zero downtime during migration, each hostname would need to be pre-validated before the flip. This would involve adding temporary [TXT records as an initial certificate DCV method](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/security/certificate-management/issue-and-validate/validate-certificates/txt/).*
  - Cutover is per council and reversible (repoint the CNAME at the shared CDN), but only while both systems run in parallel.

  *A possible (untested) workaround here, which could avoid an extra round of communication with councils, would be for us to [pre-validate over HTTP](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/security/certificate-management/issue-and-validate/validate-certificates/http/). Until the DNS flip, council hostnames point at _our_ CloudFront distribution, so we could serve the relevant HTTP DCV token ourselves (e.g. via S3 or a CloudFront Function) - these tokens should be available via the Cloudflare API. We would need to confirm the CA's HTTP check can get through CloudFront's `redirect-to-https`. If so, we can handle this step in advance and achieve a zero-downtime migration with councils only flipping one CNAME.


- **CAA records.** Cloudflare can issue edge certificates from various sources (e.g. Google Trust Services), so any council whose zone publishes CAA records that exclude our choice of CA, must update them (as it stands for our purposes, we need permission for Amazon, and this is not an issue we've come up against).

- **Councils already using Cloudflare.** As an example, Camden proxies `planningservices.camden.gov.uk` through its own Cloudflare zone, which is why it presents a `camden.gov.uk` certificate. Under Cloudflare for SaaS this becomes ["orange-to-orange"](https://developers.cloudflare.com/cloudflare-for-platforms/cloudflare-for-saas/saas-customers/how-it-works/): their zone's settings apply first, then ours. This is not especially novel, and HTTP DCV can work, but their zone's settings (WAF rules, redirects or Workers on `/.well-known/`) apply first and could break issuance or renewal. So this may 'just work', or may require additional coordination with their team.

- **Running two CDNs in series.** This is the part that seems least intuitive: running a CDN behind a CDN. Putting Cloudflare in front of CloudFront adds a hop and a second cache. Also, our CI only invalidates CloudFront, which is fine while Cloudflare doesn't cache HTML (this is the default) and assets stay content-hashed, but any future caching rules could catch us out. Longer term this might prompt us to consider serving the frontend from Cloudflare directly, but that's out of scope here.

- **Origin bypass.** Unless the origin accepts only Cloudflare traffic, the WAF can be sidestepped by calling CloudFront directly. Unlike our ALBs however, CloudFront can't be locked down with IP-based security groups. We'd need a secret header injected by Cloudflare and checked by a CloudFront Function or AWS WAF.

### Open questions

1. Which host-rewrite mechanism is available on our Cloudflare plan, and does it apply to custom-hostname traffic? This decides whether the ACM/CloudFront machinery can actually be retired (if not, this probably isn't worthwhile).
2. How does this compare to staying on AWS? We could add AWS WAF to the existing distribution, or move to [CloudFront SaaS Manager](https://aws.amazon.com/cloudfront/saas-manager/), whose multi-tenant distributions also offer per-tenant, CloudFront-managed certificates. Are we just trading horses here?
