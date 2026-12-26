import { Link } from 'react-router'
import { Logo } from './logo'
import { REPO_URL } from './nav'

export function Footer() {
  return (
    <footer className="border-t px-6 py-10">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="max-w-sm text-[13px] text-muted-foreground">
            Fact-checking on decentralized AI. Built on Bittensor subnets. Always check the sources yourself.
          </p>
        </div>
        <div className="flex gap-5 font-mono text-[12px] text-muted-foreground">
          <Link to="/check" className="hover:text-foreground">
            Check
          </Link>
          <a href="/#how" className="hover:text-foreground">
            How it works
          </a>
          <a href={REPO_URL} target="_blank" rel="noreferrer" className="hover:text-foreground">
            GitHub
          </a>
          <a href="https://bittensor.com" target="_blank" rel="noreferrer" className="hover:text-foreground">
            Bittensor
          </a>
        </div>
      </div>
    </footer>
  )
}
