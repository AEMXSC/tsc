# AEM author config for the DA Content Fragment panel

Not served by EDS (`aem-config/` is in `.hlxignore`). Copy into the XSC Showcase Cloud Manager
repository (program p153659, environment e1614585) and deploy with the full-stack pipeline.

`ui.config/osgiconfig/config.author/com.adobe.granite.cors.impl.CORSPolicyImpl~da-cf-panel.cfg.json`
goes to `ui.config/src/main/content/jcr_root/apps/<project>/osgiconfig/config.author/`.

What it allows, author only (requirements from markszulc/frescopa26 `blocks/content-fragment/README.md`):

- Origins: `https://da.live`, any `*--*--aemxsc.aem.page` / `.aem.live` site, local `aem up`.
- Paths: the Content Fragment management API (`/adobe/sites/cf/...`) and the CSRF token.
- Methods GET, HEAD, PATCH, OPTIONS; headers Authorization, Content-Type, If-Match, CSRF-Token.
- Exposes `ETag` (the panel edits only with a readable ETag). No cookies (`supportscredentials`
  false): the panel sends the DA IMS token as a bearer token.

It adds a policy; it changes no existing CORS or Referrer Filter config. Check after deploy:

```bash
curl -s -o /dev/null -D - -X OPTIONS \
  "https://author-p153659-e1614585.adobeaemcloud.com/adobe/sites/cf/fragments?path=%2Fcontent%2Fdam%2Ftsc&limit=1" \
  -H "Origin: https://main--tsc--aemxsc.aem.page" -H "Access-Control-Request-Method: PATCH" \
  -H "Access-Control-Request-Headers: authorization,if-match,csrf-token" | grep -i access-control
```
