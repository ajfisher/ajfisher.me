# Managing the footer

Edit [footer.yaml](../content/text/footer.yaml). Astro picks one lead and up to
two supporting links for each page at build time. Everyone reading that page
sees the same static HTML. A change to the selection goes live when the site
is rebuilt and deployed.

## Change the lead

Replace the whole `lead` list with one of these lines. Use slugs without dates
or slashes. The first eligible item wins.

| Goal | YAML |
| --- | --- |
| Let featured posts take over automatically | `lead: [featured]` |
| Promote Sydney, then try a post before Redshift | `lead: [aiesyd26, featured, redshift]` |
| Give one article a turn | `lead: [qantas-breach-toxic-waste, featured]` |
| Lead with Hearthvale where eligible | `lead: [hearthvale, featured]` |

**Order matters.** With `lead: [aiesyd26, redshift, featured]`, the
[homepage](https://ajfisher.me/#footer) promotes Sydney. On the
[recording](https://ajfisher.me/aiesyd26/#footer) and
[transcript](https://ajfisher.me/2026/12/07/cant-stop-wont-stop/#footer),
Redshift takes over. Redshift has no expiry, so the third choice can never
lead in this example. Featured posts still get supporting links.

For a one-off, name the post in `lead` and remove it when you're done. For
ongoing promotion, set `featured: true` in the [post](../content/text/posts)
front matter. That also puts it in contention for the homepage's featured
slots. A post entry in `features` only changes its appearance.

## Why did that link appear?

- `featured` picks the newest eligible featured post by publication date.
  The footer skips the current post, posts marked `index: false` and posts
  already visible in the homepage, archive, tag or related lists on this
  page. These exclusions apply to hand-picked posts too.
- A recording and its transcript never promote each other or share a footer.
  A transcript in a list still allows a link to the recording.
- Supporting links try to include one of each kind across the whole footer.
  They try a talk, an experiment and a featured post in that order, skipping
  the lead's kind. Talks and experiments follow **`features` order**. To show
  Redshift alongside Sydney, move its entry above Hearthvale in `features`.
- The footer skips experiments already shown on the page. When Hearthvale
  is in the list, Redshift takes its place in the supporting links.
- To retire a talk or experiment completely, remove it from both `lead` and
  `features`. If no lead matches, even with `lead: []`, the footer tries a
  featured post and then the first available item. It fills gaps with other
  distinct subjects and shrinks if it runs out.

## Choose the layout and artwork

Only the lead sets the layout. Its setting travels with it even when picked
automatically. Supporting links keep their thumbnails and stack below the
lead at 820px and narrower.

- **Title block** (`title-block`, the default) overlaps the picture with a
  pink headline. Use it for an easy-to-read title over busy artwork. On
  desktop the supporting links sit beside it.
- **After hours** (`after-hours`) puts the headline on a wide dark banner
  with supporting links below. Pick artwork with the subject on the right.
  On a phone the image fades down into the headline. Check both crops.

These are entries under the existing `features` key. Edit them in place or
copy one with a new slug.

```yaml
  qantas-breach-toxic-waste:
    layout: after-hours
    image: listimage

  aiesyd26:
    type: talk
    transcript: cant-stop-wont-stop
    title: Can’t stop, won’t stop
    label: Watch
    event: AI Engineer Sydney
    duration: 18 min

  redshift:
    type: experiment
    title: Redshift
    label: Have a play
    description: Kings Way to Melbourne Airport in six minutes?
    layout: after-hours
```

**Posts** use their own title and link. Leads prefer `featureimage` and
supporting posts prefer `listimage`. Set `image` to either key to override
both placements. The other image is the fallback. With neither, a post or
talk leads with a text-only Title block. Adjust crops in the post front
matter with `listimage-position: '70% 40%'` or `featureimage-position`.
Those settings are shared with other uses of the image.

**Talks** link to an existing [talk page](../site.v5/src/pages/aiesyd26.astro)
at `/<slug>/`. Supply the transcript's post slug for exclusions and artwork.
Talks prefer its `featureimage` even as thumbnails. Use `label` for the action
and the optional `event` for the conference name. The footer spaces them
automatically. Optional `duration` appears on leads and `description` only on
After hours leads.

**Experiments** link to `https://experiments.ajf.io/<slug>/`. Add matching
artwork at `content/img/experiments/<slug>.webp`. The optional description
also appears beside the thumbnail, so keep it short.

For a seasonal experiment, put its slug first in `lead` and leave the usual
choices below it. Set `until` on its entry in `features`, including the time
zone offset. For example, `until: '2027-01-01T00:00:00+11:00'` ends Evergreen
at midnight in Melbourne on New Year's Day. Builds from that point skip it
in both lead and supporting slots. The date itself doesn't trigger a deploy.

## Check before publishing

Run `make dev` from the repo root. Compare `/#footer`, `/blog/#footer` and
the promoted item's own page where applicable. Check the fallback, click the
destinations and inspect the crops and headline wrapping on desktop and phone.
Run `make build` for tests and a static build. It catches unknown slugs,
invalid settings and missing artwork for selected experiments. It can't
confirm that the recording or external experiment works.

For changes to the rules, see the [selector](../site.v5/src/lib/footer.mjs),
[component](../site.v5/src/components/Footer.astro) and
[tests](../site.v5/tests/footer.test.mjs). New lists should pass the entries
they actually display to `BaseLayout` as `shownPosts`.
