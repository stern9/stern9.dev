import Layout from "../components/Layout";
import Seo from "../components/Seo";
import Form from "../components/Form";
import { site } from "../lib/site";

const linkClass =
  "font-medium text-zinc-900 underline decoration-zinc-300 underline-offset-4 hover:text-accent hover:decoration-current dark:text-zinc-100 dark:decoration-zinc-700 dark:hover:text-accent-light";

const contact = () => {
  return (
    <Layout>
      <Seo
        title="Contact"
        description="Get in touch with Avram Stern — Senior Full Stack Engineer in San José, Costa Rica (UTC-6), working remotely with US and global teams."
      />
      <header className="mb-10">
        <p className="font-mono text-xs text-accent dark:text-accent-light">
          {site.location} · US &amp; global teams
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Let&apos;s talk
        </h1>
        <p className="mt-3 text-lg text-zinc-600 dark:text-zinc-400">
          Email me directly at{" "}
          <a href={`mailto:${site.email}`} className={linkClass}>
            {site.email}
          </a>
          , connect on{" "}
          <a
            href={site.social.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            LinkedIn
          </a>{" "}
          or{" "}
          <a
            href={site.social.x}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            X
          </a>
          , or use the form below.
        </p>
        <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
          Looking for my CV? View the{" "}
          <a href={site.resume} className={linkClass}>
            web résumé
          </a>{" "}
          or download the{" "}
          <a href={site.resumePdf} download className={linkClass}>
            PDF
          </a>
          .
        </p>
      </header>
      <Form />
    </Layout>
  );
};

export default contact;
