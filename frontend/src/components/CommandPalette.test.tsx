import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const navigateMock = vi.fn()
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-router-dom')>()
  return { ...actual, useNavigate: () => navigateMock }
})

// The palette reads only these hooks — mocking them lets us control exactly
// what "the user's data" is, which is also how the owner-scoping test below
// verifies the palette never surfaces anything beyond what these returned.
vi.mock('@/lib/queries', () => ({
  useServices: vi.fn(),
  useDockerConnections: vi.fn(),
  useDockerAllInstanceContainers: vi.fn(),
}))
vi.mock('@/lib/proxmox-queries', () => ({
  useProxmoxConnections: vi.fn(),
}))

import { useServices, useDockerConnections, useDockerAllInstanceContainers } from '@/lib/queries'
import { useProxmoxConnections } from '@/lib/proxmox-queries'
import { useCommandPaletteStore } from '@/lib/command-palette-store'
import { CommandPalette } from './CommandPalette'

/* eslint-disable @typescript-eslint/no-explicit-any */
const mockServices = useServices as unknown as any
const mockDockerConnections = useDockerConnections as unknown as any
const mockAllContainers = useDockerAllInstanceContainers as unknown as any
const mockProxmoxConnections = useProxmoxConnections as unknown as any

beforeEach(() => {
  navigateMock.mockReset()
  useCommandPaletteStore.setState({ open: false })

  mockServices.mockReset().mockReturnValue({
    data: [{ id: 's1', name: 'Jellyfin', mainUrl: 'https://jellyfin.example.com' }],
  })
  mockDockerConnections.mockReset().mockReturnValue({
    data: [{ id: 'c1', name: 'home-server' }],
  })
  mockAllContainers.mockReset().mockReturnValue([
    {
      data: [
        { id: 'ct1', name: 'sonarr', image: 'lscr.io/linuxserver/sonarr', composeProject: 'media', composeService: 'sonarr' },
      ],
    },
  ])
  mockProxmoxConnections.mockReset().mockReturnValue({
    data: [{ id: 'p1', name: 'pve', guests: [{ vmId: 101, name: 'nginx-lxc', guestType: 'Lxc' }] }],
  })
})

function renderPalette() {
  return render(
    <MemoryRouter>
      <CommandPalette />
    </MemoryRouter>,
  )
}

function openPalette() {
  fireEvent.keyDown(window, { key: 'k', ctrlKey: true })
}

describe('CommandPalette', () => {
  it('is closed by default', () => {
    renderPalette()
    expect(screen.queryByPlaceholderText(/search services/i)).not.toBeInTheDocument()
  })

  it('opens on Ctrl+K and shows the full navigation list with an empty query', () => {
    renderPalette()
    openPalette()
    expect(screen.getByPlaceholderText(/search services/i)).toBeInTheDocument()
    expect(screen.getByText('Navigation')).toBeInTheDocument()
    // A main nav target and a Settings sub-page both show, unfiltered.
    expect(screen.getByText('Services')).toBeInTheDocument()
    expect(screen.getByText('Settings: Notifications')).toBeInTheDocument()
    // Entity groups are empty-query-only-nav, so they shouldn't render.
    expect(screen.queryByText('Docker containers')).not.toBeInTheDocument()
  })

  it('also opens on Cmd+K (metaKey)', () => {
    renderPalette()
    fireEvent.keyDown(window, { key: 'k', metaKey: true })
    expect(screen.getByPlaceholderText(/search services/i)).toBeInTheDocument()
  })

  it('matches a service by name under the Services group', () => {
    renderPalette()
    openPalette()
    fireEvent.change(screen.getByPlaceholderText(/search services/i), { target: { value: 'jellyfin' } })
    expect(screen.getByText('Services')).toBeInTheDocument()
    expect(screen.getByText('Jellyfin')).toBeInTheDocument()
  })

  it('matches a Docker container by name under the Docker containers group', () => {
    renderPalette()
    openPalette()
    fireEvent.change(screen.getByPlaceholderText(/search services/i), { target: { value: 'sonarr' } })
    expect(screen.getByText('Docker containers')).toBeInTheDocument()
    expect(screen.getByText('sonarr')).toBeInTheDocument()
  })

  it('matches a Compose project by name under the Compose projects group', () => {
    renderPalette()
    openPalette()
    fireEvent.change(screen.getByPlaceholderText(/search services/i), { target: { value: 'media' } })
    expect(screen.getByText('Compose projects')).toBeInTheDocument()
  })

  it('matches a Proxmox guest by name under the Proxmox guests group', () => {
    renderPalette()
    openPalette()
    fireEvent.change(screen.getByPlaceholderText(/search services/i), { target: { value: 'nginx-lxc' } })
    expect(screen.getByText('Proxmox guests')).toBeInTheDocument()
    expect(screen.getByText('nginx-lxc')).toBeInTheDocument()
  })

  it('ranks a prefix match above a substring match within a group', () => {
    mockServices.mockReturnValue({
      data: [
        { id: 'a', name: 'My Jellyfin Mirror', mainUrl: 'https://x.example.com' },
        { id: 'b', name: 'Jellyfin', mainUrl: 'https://jellyfin.example.com' },
      ],
    })
    renderPalette()
    openPalette()
    fireEvent.change(screen.getByPlaceholderText(/search services/i), { target: { value: 'jelly' } })
    const items = screen.getAllByRole('option').map((el) => el.textContent)
    expect(items.findIndex((t) => t?.includes('Jellyfin'))).toBeLessThan(
      items.findIndex((t) => t?.includes('My Jellyfin Mirror')),
    )
  })

  it('selecting a service result navigates to its deep-link and closes the palette', () => {
    renderPalette()
    openPalette()
    fireEvent.change(screen.getByPlaceholderText(/search services/i), { target: { value: 'jellyfin' } })
    fireEvent.click(screen.getByText('Jellyfin'))
    expect(navigateMock).toHaveBeenCalledWith('/?service=s1')
    expect(useCommandPaletteStore.getState().open).toBe(false)
  })

  it('selecting a container result navigates to its connection + container deep-link', () => {
    renderPalette()
    openPalette()
    fireEvent.change(screen.getByPlaceholderText(/search services/i), { target: { value: 'sonarr' } })
    fireEvent.click(screen.getByText('sonarr'))
    expect(navigateMock).toHaveBeenCalledWith('/docker?connection=c1&container=sonarr')
  })

  it('selecting a Proxmox guest result navigates to its connection + vmid deep-link', () => {
    renderPalette()
    openPalette()
    fireEvent.change(screen.getByPlaceholderText(/search services/i), { target: { value: 'nginx-lxc' } })
    fireEvent.click(screen.getByText('nginx-lxc'))
    expect(navigateMock).toHaveBeenCalledWith('/proxmox?connection=p1&vmid=101')
  })

  it('only shows entities the mocked hooks returned (owner-scoping via the data source)', () => {
    renderPalette()
    openPalette()
    fireEvent.change(screen.getByPlaceholderText(/search services/i), { target: { value: 'someone-elses-service' } })
    expect(screen.getByText('No results.')).toBeInTheDocument()
    expect(screen.queryByText('Jellyfin')).not.toBeInTheDocument()
  })

  it('ignores Ctrl+K while another dialog is already open', () => {
    const decoy = document.createElement('div')
    decoy.setAttribute('role', 'dialog')
    document.body.appendChild(decoy)
    try {
      renderPalette()
      openPalette()
      expect(screen.queryByPlaceholderText(/search services/i)).not.toBeInTheDocument()
    } finally {
      decoy.remove()
    }
  })
})
