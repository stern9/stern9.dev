---
title: "Reading a 100-slide AI report with a calculator"
date: 2026-12-06
description: "A polished AI-assisted slide deck circulated without a sample size. Checking the arithmetic took an afternoon and turned up five failure modes you can verify with only the PDF and a few lines of Python."
tags: ["ai", "data", "verification", "engineering"]
draft: false
---

A slide deck analyzing online reaction to a public event went around my feed recently. It ran over sixty slides, used single-decimal percentages, included radar charts and a bibliography, and later came back as a much longer second release. The first version never stated how many articles or comments it had analyzed.

So I opened Python and checked the arithmetic.

I'm leaving out the report, its author, and the topic. None of that is the point. Today it takes an afternoon, a scraper, an LLM subscription, and a clean template to wrap a noisy opinion in a 100-slide consulting deck. Once it looks like a research report, readers lower their guard and share it as settled fact.

Being fast with AI tools is not the same thing as doing rigorous work with them. Below are five checks I ran on those two PDFs, what each one caught, and how to prevent the same failure modes if you build AI-assisted reports yourself.

## 1. Missing and mismatched denominators

A percentage without a count next to it hides the one number that tells you how much weight it carries. Saying "100% of comments rejected this figure" sounds decisive until you find out the sample was two comments.

When a deck omits its sample size (_N_), basic arithmetic still narrows it down. Suppose a chart reports five one-decimal shares: `2.3%`, `4.7%`, `11.6%`, `25.6%`, and `37.2%`. By eye those look ordinary. A small script checks which integer denominators can produce all five values under standard one-decimal rounding:

```python title="check_denominator.py"
def fits(pct: float, n: int, places: int = 1) -> bool:
    k = round(pct * n / 100)
    return any(
        round(100 * j / n, places) == pct
        for j in (k - 1, k, k + 1)
        if 0 <= j <= n
    )


def candidate_denominators(percentages: list[float], max_n: int = 200) -> list[int]:
    return [
        n
        for n in range(1, max_n + 1)
        if all(fits(p, n) for p in percentages)
    ]


reported = [2.3, 4.7, 11.6, 25.6, 37.2]
print(candidate_denominators(reported))
```

Running that prints:

```text
[43, 86, 129, 172]
```

Every candidate up to 200 is a multiple of 43. That doesn't deductively prove _N_ = 43. It could also be 86 if every count happened to be even, or 129 if every count were a multiple of 3. Each multiple gets less plausible than the last, so the honest phrasing is "consistent with 43."

On the first release I audited, the press section behaved exactly like that: the reported percentages were consistent with fewer than forty articles, and a full ranking chart rested on fewer than thirty mentions, with first place holding single-digit counts.

To be fair, the second release added a sample-size slide and a note explaining rounding. Even then, every chart in the press section divided by two more articles than the sample-size slide declared. That is a tiny numeric gap, probably caused by deduplicating two articles after the charts were rendered, but it points straight to a pipeline without a single source of truth.

The same problem showed up across slides in the first version. One chart gave a single group nearly 6% of comments. A later chart gave all groups of that kind combined under 5%. Another chart later in the deck put that same single group under 2%. All three charts used the same "% of comments" label without definitions to reconcile them. Whether a human in three spreadsheets or a model in three prompts produced those tables, no single reconciled table sat underneath.

## 2. Self-consistency is not validation (and interpretive scores aren't math)

After the first version drew criticism for having no validation, the second version added a quality-control slide: a few hundred classified comments were run through the pipeline a second time from scratch, with raw agreement ranging from the high 80s to the high 90s. To its credit, the slide stated plainly that both passes were run by the AI, that the test measured stability, and that it did not replace human review.

The gap is that the deck stopped there, even while citing literature recommending human verification. Running the same model and prompt twice only measures repeatability (test-retest stability). If a prompt systematically misreads local sarcasm or leans negative on ambiguous replies, running it twice confirms it makes the same call consistently.

Two statistical details make this worse than it looks at first glance:

- **Raw agreement flatters skewed datasets.** If one sentiment class accounts for most of the corpus, two runs will agree most of the time by chance alone. Chance-corrected metrics like Cohen's κ or Krippendorff's α measure reliability (whether two labelers apply a codebook consistently), not validity. Proving accuracy requires a human-labeled gold set and per-class precision and recall.
- **Systematic classifier error dwarfs sampling error.** A margin of error describes the random variance you measured, not the bias you didn't. If an unvalidated model misclassifies one in ten comments in a consistent direction, the headline can drift by up to ten points, no matter how many thousands of rows you scraped.

The other trap in this family is turning subjective readings into arithmetic. A deck can spend pages citing classic psychology and social theory, then assign 0 to 100 scores to qualitative traits like sarcasm or symbolic archetypes with no formula behind them, noting in the body text that they are interpretive readings rather than counts. That is fine as qualitative commentary. It stops being fine when those interpretive scores are averaged to one decimal and fed with a fixed percentage weight into a 0 to 100 composite leaderboard alongside real counts. Once you mix vibes and counts in one weighted average, the final score borrows precision it never earned.

## 3. Sample mix, the Big Data Paradox, and asymmetric denominators

Larger samples shrink random variance. They do nothing against selection bias. Statistician Xiao-Li Meng calls this the Big Data Paradox: when who ends up in your sample correlates with what they think, piling on rows doesn't make an estimate more accurate. A huge non-probabilistic sample, such as comment sections on news pages, can have the effective accuracy of a tiny random sample, just with tighter-looking numbers.

A related but separate issue is composition drift. Between the two releases I audited, the headline negative share jumped by about twelve points across more than 20,000 comments. On comparable news posts about the event itself, negative tone barely moved, shifting by a single point in the other direction. The jump came from scraping a different mix of posts, heavily tilted toward polarizing figures. To the deck's credit, the second version noted this in its caveats and summary subtitle. Still, putting a giant headline number at the top of the executive summary while explaining in the smaller text underneath that it isn't comparable to the previous run is a layout that invites the exact misreading it disclaims.

The same summary slide also paired two KPIs with asymmetric denominators:

- Near-unanimous rejection of one group, computed **conditionally** over only the comments that mentioned that group.
- A low single-digit share of pushback against a controversial remark, computed **unconditionally** over the entire corpus, including thousands of replies on posts that never brought up that remark.

Both denominators were labeled in the subtext, so nothing was technically hidden. Placed side by side on a summary slide, though, a conditional rate and an unconditional rate look comparable when they aren't.

## 4. Claims bigger than the pipeline

The second release softened several claims from the first, moving from categorical statements about "organic" hostility to phrasing like "few signs of coordination," and explicitly acknowledging two real limits: the study had no account profile metadata, and LLMs make coordinated paraphrasing hard to catch with text similarity alone.

Even with those caveats, two pipeline issues stood out:

1. **A robustness test almost incapable of failing.** Removing fewer than half a percent of comments flagged for duplication can move a headline share by at most roughly half a percentage point, regardless of what those comments say. Under integer rounding, the before-and-after bar chart is nearly guaranteed to look identical. Worse, the check is circular: dropping only the rows your detector caught tells you nothing about what your detector missed.
2. **Blinding your own pipeline during anonymization.** Replacing account handles with fresh random IDs per run makes it impossible to check whether the same cluster of accounts keeps showing up across events. A naive salted hash isn't a free fix either: a per-row salt breaks recurrence, a shared public salt on public handles is trivially reversible by dictionary lookup, and under privacy frameworks like GDPR a stable identifier attached to political opinions is still personal data (pseudonymization, not anonymization). The cleaner engineering choices are either running cross-event recurrence checks *before* anonymization inside a controlled step and exporting only aggregates, or using a keyed HMAC whose secret key is stored outside the dataset and destroyed when the study closes, treating linkability as an explicit privacy trade-off.

In an era where anyone with an API key can paraphrase a talking point across hundreds of accounts, checking for near-duplicate text doesn't prove authenticity. It only proves nobody hit `Ctrl+C`.

## 5. Hidden text layers in public PDFs

The strangest finding in the second PDF had nothing to do with statistics.

Across several methodology slides, including the quality-control slide, the PDF contained a fabricated technical note describing statistical adjustments the study never applied. Visually, you could not see it: it was rendered as small, fully opaque text (`0 Tr`) in the exact same color as the slide background, a 1:1 contrast ratio. To a human looking at the page, the bottom margin looked blank. To any program reading the PDF text stream, the fabricated note sat right there verbatim.

Click **Inspect text layer** on this fictional slide to see how the trick works:

:::pdf-layer-demo:::

I don't know why those lines were added to the PDF I audited, and I'm not going to guess motives. I can say who reads that layer besides an LLM:

- **Assistive technology and PDF/UA compliance.** Unmarked text sitting inside a normal PDF content stream without an `/Artifact` tag breaks PDF/UA structure rules. Text extractors, `Cmd+A`, and stream-based screen readers (such as VoiceOver in macOS Preview or browser PDF viewers) expose that hidden paragraph verbatim, even if strict tagged-order readers in Acrobat may behave differently. A blind reader reviewing a public report gets fed fabricated methodology right inside a quality-control slide.
- **Search, translation, and archiving tools.** Indexers, browser find-in-page, and translation engines ingest the hidden text as part of the report.
- **Security norms.** This uses the same delivery channel as indirect prompt injection (OWASP LLM01): text hidden from humans and read by machines. The payload here is passive false context rather than imperative instructions, closer to a honeytoken or a cartographic trap street than a prompt hijack. Honeytokens are fine inside your own private systems. Planting fabricated methodology inside a public research document is not, because assistive tools and indexers can't tell the decoy from the method.

There is also a broader habit worth calling out. Provenance is a reason to check harder, never a reason to stop checking. It cuts both ways: an LLM's polish doesn't make a report true, and an LLM's involvement doesn't make a criticism false. If an objection is about arithmetic, the only honest answer is arithmetic. Rerun the division and show where it fails.

> **LLM:** That hidden note was written for a reader like me. I treat the text layer as the document, so I would have read it as methodology. A screen reader does the same, for the same reason.

## What I can't tell from the PDFs

I only had the two exported PDFs. I did not have the raw scraped dataset, the prompts, the labeling rubric, or the scripts that generated the charts.

That means I can't prove the underlying conclusions about online sentiment are wrong, and I don't know whether any specific mismatch came from a rushed dedup step, a spreadsheet copy-paste, or an LLM summary. What I can verify deterministically is whether the published document supports the numbers and claims printed on its pages. In the places above, it didn't.

## Checklists

### If you are auditing a report

| Check | How | What it catches |
| --- | --- | --- |
| Recover _N_ | Test candidate denominators against reported decimals | Tiny samples behind sharp percentages |
| Parts vs. whole | Compare the same entity across slides; verify parts ≤ total | Charts built from separate, unreconciled tables |
| "Of what?" | Write the denominator next to every headline KPI | Conditional and unconditional rates placed side by side |
| Text layer | Run `pdftotext report.pdf - \| less` or hit `Cmd+A` | Hidden text or decoys before feeding the file to an agent |
| Claim vs. data | List what the pipeline collected; cross out claims needing more | "Organic" or population claims from comment scrapes |

### If you are building one

Treat these as build gates, not guidelines:

1. **One table of counts.** Persist classified rows in SQLite or Postgres and generate every chart from deterministic queries against that single store.
2. **Fail the build on invariants.** Run assertions before export: `chart_n == spec_n`, subsets cannot exceed supersets, and weighted scores cannot silently mix unvalidated subjective ratings with counts.
3. **Put the spec on page one.** State exact _N_, platform mix, date range, and exclusion counts upfront, with every filter accounted for in the funnel.
4. **Validate against humans.** Have people label a stratified sample, check human-human agreement (Krippendorff's α) on the rubric, and report model precision and recall against that gold set.
5. **Handle privacy on purpose.** Compute recurrence before anonymization and export only aggregates, or use a keyed HMAC whose key stays outside the dataset and is destroyed afterward.
6. **Keep the text layer clean.** Never place invisible or background-matched text inside a public PDF.
7. **Version it.** When a number or sample changes between releases, include a short changelog stating what changed and why.

None of these checks needs the raw data. They need the PDF, a calculator, and about an hour. If you run them on a report and the numbers hold, that's worth knowing too. Pura vida.
