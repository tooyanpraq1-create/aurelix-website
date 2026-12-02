# 04 — Admin guide

For the people who keep the website up to date. The CMS is at **`/admin`** (for example
`https://www.example.com/admin`). The admin screens are in English; every text that visitors see has an English
and a Thai field.

## Signing in and roles

Sign in with the email address and password an administrator gave you, then change the password under
**My account**. After 5 wrong passwords for one account (or 20 from one network) sign-in is paused for
15 minutes. You are signed out after 2 hours without activity and after 12 hours at the latest; unsaved changes
are not lost silently — the editor tells you to sign in again before anything is saved.

| | Editor | Administrator |
| --- | --- | --- |
| Pages, homepage, products, categories, projects, news, media, menus | ✓ | ✓ |
| Read and handle inquiries, add notes | ✓ | ✓ |
| Delete inquiries (privacy requests) | | ✓ |
| Site settings, users, activity log | | ✓ |

The server checks the role for every screen and every save. Hiding a menu item is not what protects a function.

## How publishing works

Every page, product, category, project and news article has a status:

| Status | On the website | Typical use |
| --- | --- | --- |
| **Draft** | Not visible | New content being prepared |
| **Published** | Visible | Live content |
| **Unpublished** | Not visible (visitors get “page not found”); can be published again | Temporarily offline |
| **Archived** | Not visible; restore to draft to work on it again | Old content kept for reference |

The buttons in the **Publishing** panel on the right of each editor change the status. Signed-in users can open
**Preview** for any status; visitors cannot. Publishing checks stricter rules than saving a draft — the editor
highlights what is missing:

- **Product**: a category, an English short summary and at least one image. If its category is not published,
  the product stays hidden until the category is published (the editor says so).
- **News article**: an English excerpt and article text.
- **Page sections**: the fields marked * in each section (for example the hero heading and image).

There are two ways saving works:

- **Products, categories, projects, news** — once published, **Save and update website** changes the live
  version immediately.
- **Homepage and other pages** — **Save changes** keeps a private working copy; check it with **Preview**, then
  **Publish changes**. **Discard unpublished changes** returns the editor to the live version. This lets you
  rework a page over several sessions without visitors seeing half-finished sections.

Changes appear on the website on the next page load. If two people edit the same item, the later save wins —
coordinate larger edits.

## Homepage and pages

*Homepage* opens the homepage directly; *Pages* lists all pages (About, Manufacturing, Industries, Quality,
Projects, News, Contact, Products, Privacy notice, Terms…). A page consists of **sections** that you can add,
reorder (↑ ↓), hide (eye icon) or remove:

Hero · Page header · Introduction with key facts · Text and image · Feature grid · Figures · Timeline ·
Process steps · Image gallery · Table · Certifications · Featured products · Product categories ·
Featured projects · Latest news · Call to action · Departments · Inquiry form · Rich text.

Click a section's title to open it. Lists inside sections (facts, features, milestones…) have their own add,
move and remove buttons. In *Key facts*, a unit typed after the figure (`24,000 m²`, `24,000 ตร.ม.`) is shown in a
smaller size so the figure fits on one line on phones. *Featured products / projects* and *Product categories* let you pick items; only
published items appear on the website. Page title and description at the top are used for search engines and
the browser tab (see *SEO*).

Text fields that say **Markdown** accept simple formatting: `## Heading`, `**bold**`, `- list item`,
`[link text](/products)`. Links starting with `/` stay inside the website and get the language prefix automatically.

## Products and categories

**Products → New product**: SKU (unique model code), URL slug (filled in from the name; changing it later changes
the address), category, name and short summary in English and Thai. Save as draft, then add:

> **Changing the URL slug of something already published** (product, category, project, article) moves it to a new
> address. The old address is not redirected and shows *Page not found*; the editor warns you below the field.
> Change slugs of published items only when necessary, and update links that point to the old address.


- **Images** — the first image is the main image on cards and the product page. Drag order with ↑ ↓.
- **Description and applications** — overview text (Markdown) and one application per line.
- **Technical specifications** — label/value rows shown as a table. Thai values fall back to English when empty.
- **Downloadable documents** — PDF/Word/Excel from the media library with a title.
- **Related products** and **SEO**.

The product page shows an inquiry form that tells the sales team which product the visitor asked about.

**Categories**: name, URL slug, description and image; the order of the list is the order on the website
(↑ ↓). Unpublishing a category hides it **and its products**. A category that still has products cannot be deleted.

## Projects and news

**Projects** (references) have a title, summary, industry/location/year details, cover image, more images and
the full text. **News** articles have a title, category, publication date, excerpt (used on cards and as the
search description), featured image and the article text in Markdown. News categories are managed under
*News → Categories*. Articles are listed by publication date, newest first.

## Media library

Upload images (JPEG, PNG, WebP, AVIF up to 10 MB) and documents (PDF, DOCX, XLSX up to 20 MB) here or directly from
any image field. Images are converted to WebP and their metadata (camera, GPS location) is removed. Files whose
content does not match their type, and macro-enabled Office files, are refused.

Open a file to add **alternative text** in both languages — a short description of what the image shows, read
aloud by screen readers and used by search engines. Leave it empty only for purely decorative images. The
detail page also shows **where the file is used**, lets you **replace** it everywhere at once, and deletes it
only when nothing uses it.

## Navigation

*Navigation* edits the **main menu (header)** and the **footer menu**. Each item has an English and Thai label,
a link (a website page such as `/products`, or an external `https://…` address), *Visible* and *Open in a new
tab*. Header items can have sub-items (shown in the dropdown and the mobile menu); footer top-level items are
column headings with links below. Each menu is saved as a whole with **Save menu** and is live immediately.

## SEO

Every content editor has an **SEO** section with a live preview of the Google result in both languages: search
title (aim for at most 60 characters), description (50–160 characters), sharing image and *Hide from search
engines*. Empty fields use sensible defaults (name + company, short summary or excerpt).

The **SEO overview** lists every page and item with its effective title and description in both languages,
whether it is in the sitemap, and what to improve (missing or too long texts, missing Thai). The sitemap
(`/sitemap.xml`), `robots.txt`, canonical and language links and structured data are produced automatically.

## Inquiries

Contact and product inquiries arrive in **Inquiries** with a reference number (for example `INQ-000123`) that the
visitor also sees. New inquiries are counted in the menu. Opening one marks it as read. You can:

- reply by email (opens your mail program with the reference in the subject) or call,
- add **internal notes** (never visible to the visitor),
- **close**, reopen or mark it as new again,
- filter by status, department and type, or search by name, company, email, text or reference.

Administrators can delete an inquiry and its notes permanently, for example when someone asks for their data to
be erased. Email notifications are not sent by the system — check the inbox regularly
(see [Known limitations](09-known-limitations.md)).

## Site settings (administrators)

Company name, address, phone, email, social media links, the default language for visitors who open the site
without a language in the address, the logo for search engines, the default sharing image, the footer image and
the **demonstration notice** at the top of every page. Switch the notice off only after all sample content has
been replaced with real information.

## Users (administrators)

Create accounts under *Users → New user* with a role and an initial password (use *Generate*), and pass the
password on separately. You can change a user's name and role, deactivate the account (they are signed out
immediately and can no longer sign in; their history is kept) or set a new password. You cannot remove your own
administrator role or deactivate yourself, and the last active administrator cannot be removed.

## Activity log (administrators)

Who created, changed, published, deleted or signed in, and when — filterable by content type and user. Use it to
answer “who changed this page?”.
