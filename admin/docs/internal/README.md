# sGHS Internal Documentation

Internal API documentation for the sGHS stablecoin platform, built using [Tailwind CSS](https://tailwindcss.com) and [Next.js](https://nextjs.org).

## Getting started

To get started with this documentation site, first install the npm dependencies:

```bash
npm install
```

Next, create a `.env.local` file in the root directory:

```bash
# Internal Documentation Access Password
INTERNAL_DOCS_PASSWORD=your-secure-password-here
```

Then, run the development server:

```bash
npm run dev
```

Finally, open [http://localhost:3000](http://localhost:3000) in your browser. You'll be prompted to enter the password to access the documentation.

## Password Protection

This internal documentation site is password-protected for security. All pages require authentication except static assets. The password is configured via the `INTERNAL_DOCS_PASSWORD` environment variable.

### Default Password
- Default password: `sghs-internal-2024`
- **⚠️ Change this immediately in production!**

### How It Works
1. Users are redirected to `/internal-auth` if not authenticated
2. After entering the correct password, a cookie is set (valid for 30 days)
3. The middleware checks the cookie on every request

### Changing the Password
To change the password:
1. Update the `INTERNAL_DOCS_PASSWORD` environment variable
2. Users will need to re-authenticate on their next visit

## Customizing

You can start editing this template by modifying the files in the `/src` folder. The site will auto-update as you edit these files.

## Global search

This template includes a global search that's powered by the [FlexSearch](https://github.com/nextapps-de/flexsearch) library. It's available by clicking the search input or by using the `⌘K` shortcut.

This feature requires no configuration, and works out of the box by automatically scanning your documentation pages to build its index. You can adjust the search parameters by editing the `/src/mdx/search.mjs` file.

## License

This site template is a commercial product and is licensed under the [Tailwind UI license](https://tailwindui.com/license).

## Learn more

To learn more about the technologies used in this site template, see the following resources:

- [Tailwind CSS](https://tailwindcss.com/docs) - the official Tailwind CSS documentation
- [Next.js](https://nextjs.org/docs) - the official Next.js documentation
- [Headless UI](https://headlessui.dev) - the official Headless UI documentation
- [Framer Motion](https://www.framer.com/docs/) - the official Framer Motion documentation
- [MDX](https://mdxjs.com/) - the official MDX documentation
- [Algolia Autocomplete](https://www.algolia.com/doc/ui-libraries/autocomplete/introduction/what-is-autocomplete/) - the official Algolia Autocomplete documentation
- [FlexSearch](https://github.com/nextapps-de/flexsearch) - the official FlexSearch documentation
- [Zustand](https://docs.pmnd.rs/zustand/getting-started/introduction) - the official Zustand documentation
