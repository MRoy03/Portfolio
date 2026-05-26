# Portfolio Site

A beautiful, animated personal portfolio with a built-in admin panel. Hosted on GitHub Pages.

## Features

- Animated hero with particle canvas
- Sections: Hero, About, Education, Skills, Certificates, Projects
- Admin panel with password protection
- Upload images (stored as base64)
- Export/Import JSON data
- Responsive design with glassmorphism cards
- Custom cursor, scroll animations, skill bars

## Quick Start

### 1. Deploy to GitHub Pages

1. Create a new GitHub repo (name it `username.github.io` for a root URL, or any name for `username.github.io/repo-name`)
2. Upload all these files to the repo
3. Go to **Settings → Pages → Source → main branch → / (root)**
4. Your site is live at `https://username.github.io` (or `/repo-name`)

### 2. Edit your content

Visit `https://your-site.com/admin.html`

- **First visit**: set your admin password
- **Edit** each section using the sidebar
- Click **Save Changes** after editing each section
- Click **Export JSON** → download `portfolio.json` → replace `data/portfolio.json` in your repo

> **Why export?** Changes saved in the admin panel are stored in your browser. To make them visible to all visitors, export the JSON and commit it to GitHub.

### 3. Sections you can edit

| Section | What you can add |
|---------|-----------------|
| Hero | Name, title, tagline, social links |
| About | Bio, phone, location, email, website, resume URL |
| Education | Degrees, institutions, years, grades |
| Skills | Skill categories with proficiency levels |
| Certificates | Title, issuer, date, image, credential URL |
| Projects | Title, description, category, image, tags, links |
| Settings | Accent colors, site title, admin password |

### Adding images

In the admin panel, upload images directly. They're stored as base64 in the JSON.

**For large images** (>500KB), host them separately and use the URL:
- Upload to your GitHub repo's `assets/` folder → use the raw GitHub URL
- Or use Cloudinary, ImgBB, or any image host

## File structure

```
portfolio/
├── index.html        # Portfolio page
├── admin.html        # Admin panel
├── data/
│   └── portfolio.json  # Your content (edit and commit this)
├── css/
│   ├── style.css     # Portfolio styles
│   └── admin.css     # Admin styles
└── js/
    ├── data.js       # Data management
    ├── portfolio.js  # Portfolio rendering
    └── admin.js      # Admin logic
```

## Customization

Colors can be changed in **Admin → Settings** or directly in `css/style.css`:
```css
--a1: #8b5cf6;   /* primary purple */
--a2: #06b6d4;   /* secondary cyan */
```
