'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Building2, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

export function CompanyRequestForm() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [website, setWebsite] = useState('')
  const [industry, setIndustry] = useState('')
  const [location, setLocation] = useState('')
  const [about, setAbout] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/company', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          website: website.trim() || undefined,
          industry: industry.trim() || undefined,
          location: location.trim() || undefined,
          about: about.trim() || undefined,
        }),
      })
      const data = await response.json().catch(() => ({}))

      if (!response.ok) {
        setError(data.error || 'We could not create your company profile. Please try again.')
        return
      }

      router.refresh()
    } catch {
      setError('We could not create your company profile. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-12">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-el-warm-gray">
          For companies
        </p>
        <h1 className="mt-1 text-[28px] font-semibold tracking-tight text-el-black">
          Hire on Muwaazaf.
        </h1>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-el-dark-gray">
          Create a company profile, post roles, and review applicants in one place. New
          profiles are reviewed by the Muwaazaf team before they can publish roles.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl bg-white p-6 shadow-el-card ring-1 ring-black/[0.03]"
      >
        <div className="flex items-center gap-2 text-[13px] font-medium text-el-black">
          <Building2 className="h-4 w-4 text-el-warm-gray" aria-hidden="true" />
          Company details
        </div>

        {error ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[12.5px] text-red-700">
            {error}
          </p>
        ) : null}

        <div className="space-y-2">
          <Label htmlFor="company-name" className="text-[13px] font-medium">
            Company name
          </Label>
          <Input
            id="company-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Cedar Labs"
            required
            minLength={2}
            maxLength={120}
            className="h-11 rounded-xl border-el-border-light bg-white text-[14px] shadow-none focus-visible:ring-2 focus-visible:ring-el-black/20"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="company-website" className="text-[13px] font-medium">
              Website
            </Label>
            <Input
              id="company-website"
              type="url"
              value={website}
              onChange={(event) => setWebsite(event.target.value)}
              placeholder="https://…"
              maxLength={200}
              className="h-11 rounded-xl border-el-border-light bg-white text-[14px] shadow-none focus-visible:ring-2 focus-visible:ring-el-black/20"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="company-industry" className="text-[13px] font-medium">
              Industry
            </Label>
            <Input
              id="company-industry"
              value={industry}
              onChange={(event) => setIndustry(event.target.value)}
              placeholder="e.g. Software"
              maxLength={120}
              className="h-11 rounded-xl border-el-border-light bg-white text-[14px] shadow-none focus-visible:ring-2 focus-visible:ring-el-black/20"
            />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="company-location" className="text-[13px] font-medium">
            Headquarters
          </Label>
          <Input
            id="company-location"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="e.g. Beirut, Lebanon"
            maxLength={160}
            className="h-11 rounded-xl border-el-border-light bg-white text-[14px] shadow-none focus-visible:ring-2 focus-visible:ring-el-black/20"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="company-about" className="text-[13px] font-medium">
            About the company
          </Label>
          <Textarea
            id="company-about"
            value={about}
            onChange={(event) => setAbout(event.target.value)}
            placeholder="What does your company do? What is the culture like?"
            rows={5}
            maxLength={2000}
            className="rounded-xl border-el-border-light bg-white text-[13.5px] shadow-none focus-visible:ring-2 focus-visible:ring-el-black/20"
          />
        </div>

        <Button
          type="submit"
          disabled={isLoading}
          className="h-11 w-full rounded-xl bg-el-black text-[13.5px] font-semibold text-white hover:bg-el-dark-gray disabled:opacity-60"
        >
          {isLoading ? <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          Submit company profile
        </Button>
        <p className="text-center text-[11.5px] text-el-warm-gray">
          You will be able to post roles as soon as an admin approves the profile.
        </p>
      </form>
    </div>
  )
}
