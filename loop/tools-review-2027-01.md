# Go Happy Club tools review, January 1, 2027

Dane's note: the tools didn't have enough value yet, an ordinary person couldn't follow them, and
trade show planning may matter less than reaching the people who set the shows up. Each tool was
read as a first-time visitor who has never heard the trade show words.

| Tool | Verdict | What was wrong | What changed |
|---|---|---|---|
| Trade show setup help (`/tools/trade-show-setup-help/`) | new, leads the Tools page | Nothing on the site told a newcomer who to call. | Tap a part of a drawn booth to see who may do it in your city, what a real show charged and who to call. 15 halls, every rule sourced in `_data/show_labor.yml` and every price in `_data/show_prices.yml`. |
| Swag quantity calculator | keep and improve | It asked for a "share who will take one (%)" and gave the same number four times, once per product. | Plain questions, one number to order, how many to put out each hour, and a budget check. |
| Logo mockup generator | keep and improve | Blank products until you uploaded a file. | Shows a typed name right away, clears a white box around a logo, warns when a logo is hard to see, saves all four as one picture. |
| Booth checklist (was the planner) | keep, out of the spotlight | Long, full of trade words, and only for trade shows. | Works for markets and school fairs too, adds dates to a calendar. Its venue picker moved into the setup tool. |

## Why use the setup tool instead of asking an AI

Dane's bar: answer the questions it asks, and be better than text from an AI. The tool shows

- **your booth, drawn**, colored by who may do each part under your hall's own rule;
- **the week as a price strip**, with your set-up and take-down on it, so moving a job from
  Saturday to a weekday morning visibly changes the bill;
- **real prices from one named show or the hall**, with a link and the date checked, and never an estimate;
- **cities side by side** on the same price lists;
- a page to print for a boss, and a message holding only the questions no public page answers.

Prices go stale faster than rules. Refresh `_data/show_prices.yml` from each hall's next public
price list and change its `checked` date.

## Who would now have a reason to link

- **Show organizers and associations** with a page for new exhibitors: link to one city, like `#chicago`, or embed the tool.
- **State trade and export offices, small business centers and chambers** that train first-time exhibitors: the setup tool and the booth checklist.
- **Craft fair and market organizers**: the booth checklist, which now covers vendors, canopies and permits.
- **Exhibit builders and trade show blogs**: the city rules, because each one names its source and the date checked.
- **School, PTA and nonprofit event sites**: the swag calculator and the typed-name mockup.

Rules change. ESCA says an updated labor guide is coming in spring 2027, so re-check
`_data/show_labor.yml` against it then and change the `checked` date.
