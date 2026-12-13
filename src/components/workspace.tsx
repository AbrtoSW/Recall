"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, useState } from "react";
import { CalendarDays, ChevronDown, ChevronRight, CodeXml, Download, LogOut, Map as MapIcon, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { catalog, problemSlug, search, titleFromSlug } from "@/lib/catalog";
import type { Problem } from "@/lib/types";
import icon from "@/app/icon.svg";

const showSearch = createContext<(query: string) => void>(() => {});

export function AddProblem({ query = "" }: { query?: string }) {
  const open = useContext(showSearch);
  return <Button className="add-button" onClick={() => open(query)}><Plus />Add problem</Button>;
}

function Brand() {
  return <Link href="/" className="brand"><Image src={icon} width={34} height={34} alt="" />Recall</Link>;
}

async function auth(signIn: boolean) {
  const result = await fetch(`/api/auth/${signIn ? "sign-in/social" : "sign-out"}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(signIn ? { provider: "github", callbackURL: "/" } : {}),
  });
  if (!result.ok) throw Error();
  location.assign(signIn ? (await result.json()).url : "/");
}

export function SignIn({ configured }: { configured: boolean }) {
  const [error, setError] = useState(false);
  return <main className="login panel">
    <Brand />
    <h1>Private workspace</h1>
    {configured ? <>
      <p>Use the GitHub account linked to this tracker.</p>
      <Button onClick={() => auth(true).catch(() => setError(true))}>Continue with GitHub</Button>
      {error && <p role="alert">Couldn’t start sign-in. Please try again.</p>}
    </> : <p>Access is disabled until the production database and owner sign-in are configured.</p>}
  </main>;
}

function Finder({ initial, problems, close }: { initial: string; problems: Problem[]; close: () => void }) {
  const [query, setQuery] = useState(initial);
  const router = useRouter();
  const slug = problemSlug(query);
  // Tracked problems arrive in due-date order. Keep them ahead of untried matches.
  const all = new Map([...problems, ...catalog].map(p => [p.slug, p]));
  const results = search(query, Array.from(all.values()));
  const isNew = slug && !results.length;
  return <>
    <DialogTitle className="text-xl font-semibold">Find a problem</DialogTitle>
    <Input autoFocus className="h-11" placeholder="Search by title or paste a LeetCode link" aria-label="Search problems"
      value={query} onChange={e => setQuery(e.target.value)}
      onKeyDown={e => {
        if (e.key === "Enter" && results.length) {
          close();
          router.push(`/problems/${results[0].slug}`);
        }
      }} />
    {isNew ? <form key={slug} className="new-problem" onSubmit={e => {
      e.preventDefault();
      const values = new FormData(e.currentTarget);
      const params = new URLSearchParams({ title: String(values.get("title")).trim(), difficulty: String(values.get("difficulty")) });
      close();
      router.push(`/problems/${slug}?${params}`);
    }}>
      <a className="break-all text-primary underline" target="_blank" rel="noopener noreferrer"
        href={`https://leetcode.com/problems/${slug}/`}>leetcode.com/problems/{slug}/</a>
      <label>Problem title<Input name="title" required pattern=".*\S.*" maxLength={160}
        defaultValue={titleFromSlug(slug)} /></label>
      <label>Difficulty<select name="difficulty" defaultValue="" required>
        <option value="" disabled>Choose difficulty</option>
        <option>Easy</option><option>Medium</option><option>Hard</option>
      </select></label>
      <Button type="submit">Continue <ChevronRight /></Button>
    </form> : <div className="finder-results">
      {results.length ? results.map(p => <Link prefetch={false} key={p.slug} href={`/problems/${p.slug}`} onClick={close}>
        <span>{p.title}</span><span className={`tag ${p.difficulty}`}>{p.difficulty}</span>
      </Link>) : <p>No match. Use a link in the format https://leetcode.com/problems/two-sum/ to add a problem.</p>}
    </div>}
  </>;
}

const links = [
  ["/", "Today", CalendarDays],
  ["/roadmap", "Roadmap", MapIcon],
  ["/solutions", "Solutions", CodeXml],
] as const;

export function Workspace({ children, demo, problems }: { children: React.ReactNode; demo: boolean; problems: Problem[] }) {
  const path = usePathname();
  const [query, open] = useState<string | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        open("");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return <showSearch.Provider value={open}>
    <header className="topbar"><div className="wrap bar-inner">
      <Brand />
      <nav>{links.map(([href, label, Icon]) => <Link key={href} href={href}
        aria-current={path === href ? "page" : undefined}><Icon />{label}</Link>)}</nav>
      <div className="tools">
        <Button variant="ghost" className="quick-search" aria-label="Search problems" onClick={() => open("")}>
          <Search /><span>Search problems</span><kbd>⌘ K</kbd>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger className="avatar" aria-label="Account menu">
            <Image src="/fox.png" unoptimized width={35} height={35} alt="" /><ChevronDown size={15} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 p-2">
            <p className="px-2 py-2 text-xs text-muted-foreground">{demo ? "Local demo · Sample data" : "Personal workspace"}</p>
            <DropdownMenuItem render={<a href="/api/export" download />}><Download />Export JSON</DropdownMenuItem>
            {!demo && <DropdownMenuItem onClick={() => auth(false).catch(() => setError(true))}><LogOut />Sign out</DropdownMenuItem>}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div></header>
    {error && <p role="alert" className="text-center">Sign-out failed. Please try again.</p>}
    <main className="wrap content">{children}</main>
    {demo && <footer>Local demo · Sample data only</footer>}
    <Dialog open={query !== null} onOpenChange={value => !value && open(null)}>
      <DialogContent className="sm:max-w-lg p-6" aria-describedby={undefined}>
        {query !== null && <Finder initial={query} problems={problems} close={() => open(null)} />}
      </DialogContent>
    </Dialog>
  </showSearch.Provider>;
}
