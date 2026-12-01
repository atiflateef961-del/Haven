This is Haven's Next.js application in a pnpm workspace. Run it from the repository root with `corepack pnpm --filter @hms/web dev`; `WEB_PORT` controls the port (default 3000), and the shared `API_HOST`/`API_PORT` settings configure API requests.

## Getting Started

The dev launcher checks the configured port and reports the owning PID and command when occupied. It never stops an unverified process. To stop a confirmed Haven dev process automatically:

```bash
corepack pnpm --filter @hms/web dev -- --kill
```

Open `http://localhost:<WEB_PORT>` (default `http://localhost:3000`) with your browser.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
