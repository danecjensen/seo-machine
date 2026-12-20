// Paste into the Cloudflare connector's execute tool. Returns, per site, the last 7 days of
// page views and uniques, and how often each crawler fetched a guide page.
// The free plan keeps detailed request data for about a week, so run this at least weekly.
async () => {
  const zones = { "gohappyclub.com": "70979a4298507f83c795fbc905274e6b", "bannergoods.com": "e36900df5a5b04c5f12b8566516de956" };
  const bots = { googlebot: "%Googlebot%", bingbot: "%bingbot%", oai_searchbot: "%OAI-SearchBot%", gptbot: "%GPTBot%", claudebot: "%ClaudeBot%", perplexitybot: "%PerplexityBot%" };
  const until = new Date();
  const since = new Date(until.getTime() - 7 * 864e5);
  const day = (d) => d.toISOString().slice(0, 10);
  const gql = (query, variables) => cloudflare.request({ method: "POST", path: "/graphql", body: { query, variables } });
  const out = { since: since.toISOString(), until: until.toISOString() };
  for (const [site, zone] of Object.entries(zones)) {
    const totals = await gql(`query($zone:String!,$since:Date!,$until:Date!){viewer{zones(filter:{zoneTag:$zone}){httpRequests1dGroups(limit:10,filter:{date_geq:$since,date_lt:$until}){sum{pageViews} uniq{uniques}}}}}`,
      { zone, since: day(since), until: day(until) });
    const days = totals.data.viewer.zones[0].httpRequests1dGroups;
    const row = { pageviews: days.reduce((a, d) => a + d.sum.pageViews, 0), uniques: days.reduce((a, d) => a + d.uniq.uniques, 0) };
    for (const [name, ua] of Object.entries(bots)) {
      const r = await gql(`query($zone:String!,$since:Time!,$until:Time!,$ua:String!){viewer{zones(filter:{zoneTag:$zone}){all:httpRequestsAdaptiveGroups(limit:1,filter:{datetime_geq:$since,datetime_lt:$until,userAgent_like:$ua}){count} guides:httpRequestsAdaptiveGroups(limit:1,filter:{datetime_geq:$since,datetime_lt:$until,userAgent_like:$ua,clientRequestPath_like:"/guides/%"}){count}}}}`,
        { zone, since: since.toISOString(), until: until.toISOString(), ua });
      const z = r.data.viewer.zones[0];
      row[name] = { all: z.all[0]?.count ?? 0, guides: z.guides[0]?.count ?? 0 };
    }
    out[site] = row;
  }
  return out;
};
