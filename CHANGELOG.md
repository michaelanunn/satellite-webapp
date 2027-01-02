# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/2.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

Version 0.2.0 will have

- The personal account stays the main feeder
- Later: move people from the personal account into enterprise company workspaces
- Virtual office tab

## [Unreleased] - Version 0.0.5 6 January 2027

- Fixed the stripe connection to be like Rocket Money
- Each company workspace is a separate account, with its own teams and people
- Office feature prototype


#### To be fixed, aesthetics
- fix supabasee connection to do custom oauth with custom url

#### To be fixed, improved UX
- [Done] to be able to add an inline edit for the heading of the groups within relationships and imagery, that appear on the right hand side but only the first quarter of the screen instead of the default first and fourth quarters.
This feature should be implemented by just clicking on the name of the group
- [Done] make the notes on the relationship section to just open half page like the deafult
- [Done] When creating a description about a person, as you type a text there should be a thing that happens after midnight that fosilizes the comment. for example, you have the whole day to write a description but it automatically fosilizes the thought after midnight. 
For example,
if a user adds
"I thought it was very thoughtful that person A donated x amount to the homeless today, 
I felt very inspired"
After midnight it becomes,
31 Dec '26 "I thought it was very thoughtful that person A donated x amount to the homeless today, 
I felt very inspired"
Without changing any color, highlights or anything. it will just come automatically. After midnight in EST or timezone configured in settings. 
- [Done] The topbar that exists within World should be in line at the very top, it is too low right now.
- [Done] Add a note inline of imagery page that says "Try to be as vivid as possible when describing the memory"


### To be fixed, github aesthetics
- Fix commit history

## [0.0.4] - Version 0.0.4 31 December 2026

Summary;
- Built page for an office for ai agents, 
- UI for stripe connections, unbuilt backend
- Stellar Landing page improvement
- calendar connections.
- Created a logo for project
- Changed from Newsreader font to Helvetica
- 

### Added

- Sign up has its own page with the Satellite logo, email signup, and Sign up with Google
- Onboarding asks for your name, and optionally a phone number, then keeps those details with the signed-in account
- A Settings page for profile, security, notifications, connected accounts, and privacy
- Link in Settings to connect Capital One, Bank of America, debit cards, and credit cards, with a spending view on Economics for balances, categories, recurring charges, and transactions
- Companies under Goals; creating a company opens a workspace underneath it
- A company workspace keeps its own teams and people, separate from the personal account
- Adding a dashed list of names to a relationship group, such as "- person a", adds each person
- Quantified Self week view reads Apple Calendar through a Swift EventKit helper
- Quantified Self Macro calendar synced with Apple Calendar, with day, week, month, year, and agenda views
- Quantified Self Week shows Apple Calendar through the Swift EventKit helper

### Changed

- The landing page uses a fixed top bar, large Helvetica type on the lower left, a moving orbit in the hero, and longer copy through each section
- The "This page didn't load" screen uses the Satellite logo and the dark star-field look
- Settings uses the Account Settings 09 layout, with the section list beside the form whenever the settings card is wide enough
- Settings profile shows the signed-in email and the name and phone from onboarding
- Projects in the sidebar is a single page again; Goals and Companies subtabs are gone
- Relationships is a single sidebar page; Debrief, Queue, and Audit are gone
- Quantified Self in the sidebar opens Micro, then Macro underneath
- Projects in the sidebar opens Goals, then Companies underneath
- The signed-in app uses a sidebar for navigation instead of the top bar
- Headings and the sidebar in the signed-in app use Inter
- The collapsed sidebar shows the expand icon in place of the Satellite brand
- The sidebar matches the shadcn sidebar demo, with Settings under Imagery and no Satellite mark
- Settings titles no longer use the Satellite name
- The sidebar and leftover template copy use Satellite instead of Finora
- Brand lockups use the dropped SVG logo, with no extra Satellite text beside it
- The sidebar workspace button uses satellite_logo_0.0.4.png as its mark
- Companies start empty, with no sample company
- The Companies list no longer shows helper text, a name field, or an empty-state card; removing a company asks for confirmation first
- Labels use the regular type instead of the tiny uppercase mono font
- The sidebar is grouped into Platform, Social, Projection, and Execution
- The sidebar groups are Platform, Social, Execution, and Results
- Quantified Self keeps Day and Journal, and the week view is gone
- Quantified Self uses the full page width
- Economics opens Rings and Spending from the sidebar
- Companies live on the Projects page; the standalone Companies page is gone
- Economics no longer shows the version 3 note or the Spending and Rings switch
- Sidebar groups sit closer together
- The name menu at the bottom of the sidebar has Sign out and Add account
- Private view sits at the very bottom of the sidebar
- The sidebar keeps Settings under the Account header; the separate Account page is gone
- Calendar is the old Quantified Self Macro page
- Office is a blank Execution page
- Account sits above Settings in the sidebar, with profile, security, notifications, connected accounts, and privacy

Version 0.1.0 will have

- Main dashboard refactor to add a new global section
- to add a 3d city, global opportunities page inspired by pja.fyi,
- 3D spatial WASD walkable visualization of memories on the Imagery page, with beautiful imagery
- City like view of personal economy ecosystem
- Property owned per person

### Fixed

- ring should be centered underneath the url, now it is a little to the left
- the white line animation while typing will be standard, fixed from this broken on january page of quanitifed self.

### Added

- Economics page now has Link for actual spending, similar to Rocket Money
- Quantified self

## [0.0.3] - 12-28-2026

Version 0.0.3 will have

- landing page version 3, right now it is AI bare bones
- Improvement on aesthetics for the rings on the economics page, improvement on navigation, scrollability
- Track tangible cashflow of cash earned / spent + impact associated with projects on the economics page

### Added

- Quantified Self has a Journal tab with a long writing space for the day
- Economics years open on the right, with notes for that year
- Economics month popups have notes and cash you can type and edit
- Economics month notes include a Rockefeller: Fully focus on one priority line
- Economics months stay clickable when a project or person span covers them
- Economics has a top-left filter for picking the first year
- Economics has a Cash sticky note for money earned and money spent

### Changed

- Economics left notes start condensed, and a year page closes when you click away
- Economics selected month is easier to see on the year rings
- Hovering a year on Economics and scrolling changes the focus year, with a lighter, reversed wheel
- Hovering a month on Economics and scrolling moves the active month, and Cash, Projects, Goals, and People follow that month
- Landing goal circles are smaller
- Relationships landing label uses the sans typeface
- Landing relationship groups are smaller, and Hamumu sits in the Makers circle
- Shockinator sits in the Carnival circle on the landing World preview
- Landing section labels use the display typeface
- Economics year rings show project and person spans as clean bands
- Quantified Self sleep is logged from bedtime to waking
- Text inputs accept longer names, titles, notes, and log lines
- Quantified Self opens on the day view
- Landing World preview is interactive: drag the spheres and clusters
- Landing demo is seeded with more Growtopia characters
- Mobile header, safe areas, and page loading for iOS

### Fixed

- Economics rings keep November and December in the first quadrant
- Economics rings stay visible on small screens

## [0.0.2] - 2026-12-25

Added the new economics, Quantified self and Imagery tab

note, the economics page is not functional in this version, and it will be available in 0.0.3

### Added

#### Landing page 0/7

- Version two of landing page, added snapshots of product filled with growtopia game characters and events

#### Home page 1/7

- added a + button that is an instant add thought person. Works by pressing the + button → search a name → add a thought.

#### Projects page 3/7

- change the goals name to projects and the tab, and the slug too.

- i want the changing of goals and emojis to change instantly without having to press save goals.
- added a project management section, similar to devops ongoing projects
- middle section instead of sticky notes will be the project management
- and at the very bottom we will have the sticky note page (as existing)

#### World page 4/7

- I want a filter icon for the World page, I want to be able to hide certain relationship groups, and certain goals. the same icon that was present on the relationships page

- change symbol→I also want you to change paint terrain to just paint icon, same for rings but just use a different icon for it. But essentially leave it as a icon only.
- Eventually i want to be able to connect people to other people. I need to practice traversing between networks, i bet that is a fun game to play. I want the left mouse hold down to make them the center of the world, where there will be yellow lines that sprout out of this small circle, which are people that they know, these will be a secondary coi want to pull up a profile of everything.

#### Economics page 5/7

- Stacked 3D year rings, with a year slider on the right
- Click a month to select it; scroll to change the focus year; Shift-scroll to move month by month
- Manual income and expense entry, optionally tied to a project
  Left rail lists project names from Goals, with no emojis
- Drag a project onto a month, then use the month chips to stretch it; overlapping projects stack as colored slime, and a month with only one project stays at floor level
- Left side should have projects, goals and people that are draggable onto rings
- Right side has addable stats with no panel background
- created supabase sql for future migration

#### Quantified Self page 6/7

- Purpose: maintaining image, reputation, appearance and personal branding to others in life and internet

- By: Tracking healthy sleep, mood, health, <u>appearance,</u> a good friend, linkedin followers i have month over month, people met a month,

- Through: Keepiing accountability by logging a what i do consciously entry every day, building habits etc., quantifiable goals like certain actions every day eg sleep at 10 pm, wake up at 6 am, makeup everyday, logging everything you eat everyday, pages of books read a day. More for long term habits over short term spurts.

#### Imagery page 7/7

- replica of relationship page but meant for storing memories, grouped by category.
- Purpose: to acheive goals and make future goals seem as attainable as past goals achieved. And as a reminder that you have achieved your goals before. Psychocybernetic-esque goal director.

### Fixed

- changed Goals tab to be called Projects
- added agents.md to git ignore
- erased roadmap.md
- fixed hidden card mechanism. the hidden view should hide the category of relationships, the name of the projects but not the names of the people involved. The description and notes of projects should also be hidden.
- fixed the start date logging on projects page

## [0.0.1] - 2026-12-12 to 2026-12-24

Going from idea to initial MVP / prototype. Prototyping happened across multiple days, evolving from **Index Cards** into **Satellite** with rapid iteration, schema changes, and fixes between commits.

### Overview & Navigation

- Renamed app from **Index Cards** to **Satellite**
- Four top navigation tabs: **Home | Relationships | Goals | World**.
- Private / Redacted view toggle (`useRedact()
- Streamlined navigation by removing **Queue**,
- Added Vercel hosting

### Added

#### Authentication, Backend & Migration

- Email/password sign-in and password reset flow.
- Migrated Google OAuth from Lovable-managed auth to direct Supabase Google OAuth
- Full Postgres schema across 8 ordered migrations

#### Home

- Person of the day: randomly chosen daily contact
- Thought tracker for next conversation
- Inspiration: Bill Clinton logged people's names, contact details, backgrounds, and notes from conversations (amassing ~10,000 contacts that came useful for his presidential election.)
- Quotes section, started blank, below are 4 template quotes you may choose to add:

```text
i am only interested in playing long term games with long term people.
-Naval Ravikant

Integrity, Intelligence and Energy. But do not hire if they lack the first one.
- Warren buffets advice for finding a business partner

finding business partner → find the best possible → don’t go and marry the first person you see.
- Peter Thiel

Nothing is more expensive than something free
- Japanese Proverb

```

#### Relationships

Added the relationships page

#### Projects

Added the Projects page

#### World

Added the World page

[0.0.1]: https://github.com/michealanunn/satellite/releases/tag/v0.0.1
