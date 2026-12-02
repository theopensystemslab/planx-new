# 13. Proxy traffic to custom domains via Cloudflare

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

Finally, there are our custom domains, which are the real focus of this ADR. As per the [how-to](../../../doc/how-to/how-to-setup-custom-domains.md), currently we ask councils to add two DNS records, one to enable us to validate the shared ACM certificate, and another to send traffic from their custom domain to our CloudFront distribution. THat is, we don't control these DNS zones, so it's not straightforward to put the custom domains behind Cloudflare.

Enter [Cloudflare for SaaS](https://blog.cloudflare.com/introducing-ssl-for-saas/).


## Decision

Firstly, we should put the frontend behind the orange cloud. This is an easy win that is a latent result of previous work.

Secondly, we should migrate our AWS ACM/CloudFront solution for custom domains, to a solutuion based on Cloudflare for SaaS.

## Consequences

Lorem ipsum.
