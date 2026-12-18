# Koustav Manna, portfolio

Source for [koustav-manna.dev](https://koustav-manna.dev), my personal site. It covers my work in
full-stack web development, AI/ML, and system design and MLOps, my internship at mastyf.ai, and my
open-source contributions.

## Pages

| Route     | What's on it                                                                                          |
|-----------|-------------------------------------------------------------------------------------------------------|
| `/`       | Signed intro, about, work experience (internship and open source), disciplines, stack, contact form  |
| `/webdev` | Web stack, a Next.js server action sample, web projects                                               |
| `/ai-ml`  | The ML pipeline, toolkit, a PyTorch training sample, ML projects including Protocol X and Verity      |
| `/others` | System design, low-latency trading and MLOps, the six MLOps stages, a Redis caching sample, projects  |

## Stack

- Next.js 14 (App Router), React 18, TypeScript
- Tailwind CSS, with the design tokens and type styles in `frontend/app/globals.css`
- Framer Motion for the intro and hero animations, Lenis for smooth scrolling
- Resend to email contact form enquiries
- lucide-react icons, Vercel Analytics
- Fonts from Google Fonts: Arapey for text, Playfair Display for section headings, Herr Von
  Muellerhoff for the signature, IBM Plex Mono for code

## Run it locally

You need [Bun](https://bun.sh) (npm works too).

```bash
cd frontend
bun install
bun dev
```

The site runs at [http://localhost:3000](http://localhost:3000). For a production build, run
`bun run build` and then `bun start`.

### Contact form

The form posts to `frontend/app/api/contact/route.ts`, which emails the enquiry through
[Resend](https://resend.com). Copy `frontend/.env.example` to `frontend/.env.local` and fill it in:

| Variable             | Needed   | What it does                                                                                       |
|----------------------|----------|----------------------------------------------------------------------------------------------------|
| `RESEND_API_KEY`     | Yes      | Without it the form replies "The form isn't available right now."                                  |
| `CONTACT_TO_EMAIL`   | No       | Inbox that receives enquiries. Defaults to koustav.2005.manna@gmail.com                            |
| `CONTACT_FROM_EMAIL` | No       | Sender address. Needs a domain verified in Resend; until then, mail only reaches the Resend account's own address |

On Vercel, add the same variables under Settings > Environment Variables.

`NEXT_PUBLIC_SITE_URL` is optional and sets the base URL in `sitemap.xml`. It defaults to
`https://koustav-manna.dev`.

## Layout

```
frontend/
├── app/
│   ├── page.tsx              home
│   ├── webdev/ ai-ml/ others/
│   ├── api/contact/route.ts  emails enquiries through Resend
│   ├── globals.css           colours, type and component styles
│   ├── layout.tsx            metadata, navbar, footer, loader
│   └── sitemap.ts robots.ts
├── components/
│   ├── Signature.tsx         the handwritten name and page titles
│   ├── signature-strokes.ts  generated pen strokes (see below)
│   ├── Loader.tsx            the intro screen
│   ├── EnquiryForm.tsx
│   └── ...
├── lib/enquiry.ts            form fields and limits shared by the form and the API route
└── scripts/signature_strokes.py
backend/                      optional FastAPI app (see below)
```

## The signature

The name and the page titles are written out stroke by stroke, as if by a pen. A font stores
letter outlines, not the path a pen takes, so `frontend/scripts/signature_strokes.py` traces the
centre line of each glyph, orders the strokes the way a hand would move, and writes
`frontend/components/signature-strokes.ts`.

To add a new title, add its text to `LINES` in the script and run it again:

```bash
pip install fonttools uharfbuzz scikit-image opencv-python numpy
python frontend/scripts/signature_strokes.py path/to/HerrVonMuellerhoff-Regular.ttf
```

The font is on [Google Fonts' GitHub](https://github.com/google/fonts/tree/main/ofl/herrvonmuellerhoff).
A title that isn't in the generated file still shows; it's revealed left to right instead of
being written.

## Backend

`backend/` holds a small FastAPI app with `/`, `/health`, `/contact` and `/projects`. The site
doesn't call it, and its data is out of date: it still describes the earlier blockchain focus.
To run it you need [uv](https://docs.astral.sh/uv/) and Python 3.11 or later:

```bash
cd backend
cp .env.example .env
uv sync
uv run python main.py
```

The API runs at [http://localhost:8000](http://localhost:8000), with docs at `/docs`.

## License

MIT
