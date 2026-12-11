import Image from "next/image";
import Link from "next/link";
import { HiArrowUpRight } from "react-icons/hi2";
import { FaGithub } from "react-icons/fa";
import type { ProductWork, Project } from "../lib/projects";

const CardItem = ({
  title,
  year,
  image,
  terminal,
  previewURL,
  previewLabel = "Live site",
  codeURL,
  description,
  stack = [],
}: Project) => {
  // Projects whose demo is offline have no previewURL: link to the source.
  const href = previewURL || codeURL;
  const coverIsInternal = href.startsWith("/");
  const previewIsInternal = previewURL?.startsWith("/") ?? false;

  const cover = image ? (
    <Image
      src={image}
      alt=""
      width={600}
      height={500}
      sizes="(min-width: 640px) 360px, 100vw"
      className="aspect-16/10 w-full object-cover object-top transition-transform duration-500 group-hover:scale-[1.02]"
    />
  ) : (
    <div className="relative aspect-16/10 w-full overflow-hidden bg-[#07111f]">
      <pre className="p-4 font-mono text-[10px] leading-[1.6] text-zinc-300 sm:text-[11px]">
        {terminal}
      </pre>
      <div className="absolute inset-y-0 right-0 w-10 bg-linear-to-l from-[#07111f] to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-8 bg-linear-to-t from-[#07111f] to-transparent" />
    </div>
  );

  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/40 dark:hover:border-zinc-700">
      {coverIsInternal ? (
        <Link
          href={href}
          className="block overflow-hidden border-b border-zinc-200 dark:border-zinc-800"
          tabIndex={-1}
          aria-hidden
        >
          {cover}
        </Link>
      ) : (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="block overflow-hidden border-b border-zinc-200 dark:border-zinc-800"
          tabIndex={-1}
          aria-hidden
        >
          {cover}
        </a>
      )}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-medium text-zinc-900 dark:text-zinc-100">
            {title}
          </h3>
          <span className="text-sm tabular-nums text-zinc-500 dark:text-zinc-400">
            {year}
          </span>
        </div>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          {description}
        </p>
        {stack.length > 0 && (
          <ul className="mt-4 flex flex-wrap gap-1.5">
            {stack.map((tech) => (
              <li
                key={tech}
                className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
              >
                {tech}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5 flex gap-4 text-sm font-medium">
          {previewURL &&
            (previewIsInternal ? (
              <Link
                href={previewURL}
                aria-label={`${previewLabel}: ${title}`}
                className="inline-flex items-center gap-1 text-zinc-900 hover:text-accent dark:text-zinc-100 dark:hover:text-accent-light"
              >
                {previewLabel} <HiArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <a
                href={previewURL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${previewLabel}: ${title}`}
                className="inline-flex items-center gap-1 text-zinc-900 hover:text-accent dark:text-zinc-100 dark:hover:text-accent-light"
              >
                {previewLabel} <HiArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ))}
          <a
            href={codeURL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Source for ${title} on GitHub`}
            className="inline-flex items-center gap-1.5 text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
          >
            <FaGithub className="h-3.5 w-3.5" /> Source
          </a>
        </div>
      </div>
    </article>
  );
};

// Card for private product work: no source link, optional screenshot or terminal trace.
export const ProductWorkCard = ({
  title,
  client,
  period,
  description,
  stack,
  image,
  imageAlt,
  terminal,
  caseStudy,
}: ProductWork) => {
  const details = (
    <div className="flex flex-1 flex-col p-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-mono text-xs text-accent dark:text-accent-light">
          {client}
        </p>
        <span className="shrink-0 whitespace-nowrap text-sm tabular-nums text-zinc-500 dark:text-zinc-400">
          {period}
        </span>
      </div>
      <h3 className="mt-2 font-medium text-zinc-900 dark:text-zinc-100">
        {title}
      </h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
        {description}
      </p>
      <ul className="mt-4 flex flex-wrap gap-1.5">
        {stack.map((tech) => (
          <li
            key={tech}
            className="rounded-md bg-zinc-100 px-2 py-0.5 text-xs text-zinc-600 dark:bg-zinc-800 dark:text-zinc-300"
          >
            {tech}
          </li>
        ))}
      </ul>
      {caseStudy && (
        <Link
          href={caseStudy.href}
          className="mt-5 inline-flex items-center gap-1 text-sm font-medium text-zinc-900 hover:text-accent dark:text-zinc-100 dark:hover:text-accent-light"
        >
          {caseStudy.label} <HiArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );

  if (image) {
    return (
      <article className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
        <div className="border-b border-zinc-200 bg-[#0d1411] dark:border-zinc-800">
          <Image
            src={image}
            alt={imageAlt ?? `${client} interface screenshot`}
            width={2000}
            height={1459}
            sizes="(min-width: 768px) 720px, 100vw"
            className="block h-auto w-full"
          />
        </div>
        {details}
      </article>
    );
  }

  if (!terminal) {
    return (
      <article className="flex flex-col rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900/40">
        {details}
      </article>
    );
  }

  return (
    <article className="grid overflow-hidden rounded-xl border border-zinc-200 bg-white md:grid-cols-[1.15fr_1fr] dark:border-zinc-800 dark:bg-zinc-900/40">
      {details}
      <div className="relative overflow-hidden border-t border-zinc-200 bg-[#07111f] md:border-l md:border-t-0 dark:border-zinc-800">
        <pre className="p-5 font-mono text-[10.5px] leading-[1.65] text-zinc-300 sm:text-[11px]">
          {terminal}
        </pre>
        <div className="absolute inset-y-0 right-0 w-10 bg-linear-to-l from-[#07111f] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-8 bg-linear-to-t from-[#07111f] to-transparent" />
      </div>
    </article>
  );
};

export default CardItem;
