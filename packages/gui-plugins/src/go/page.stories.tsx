import type { UsageLimitsInfo } from "@opencode/client/promise"
import { usePlugin } from "@opencode/plugin/gui"
import { PluginContext } from "@opencode/plugin/gui/host"
import type { JSX } from "solid-js"
import { SettingsPanel } from "../../../stories/mocks/gui-plugins/settings-page"
import GoPage, { type GoServer } from "./page"

const hour = 3_600_000

const workspace = { id: "wrk_story", name: "Acme", usageURL: "https://opencode.ai/console/wrk_story/usage" }

const subscribed: UsageLimitsInfo = {
  workspace,
  budgets: [],
  go: {
    rolling: { percent: 42, limited: false, resetsAt: Date.now() + 3 * hour + 20 * 60_000 },
    weekly: { percent: 100, limited: true, resetsAt: Date.now() + 52 * hour },
    monthly: { percent: 18.4, limited: false, resetsAt: Date.now() + 19 * 24 * hour },
  },
}

/** A server whose usage limits answer `limits` once synced; `sync` decides how the refresh settles. */
function server(input: { limits: UsageLimitsInfo | null | undefined; sync?: () => Promise<void> }): GoServer {
  return {
    data: {
      location: {
        usage: { limits: () => input.limits, sync: input.sync ?? (async () => undefined), invalidate: () => undefined },
      },
    },
  }
}

// Subscribe, Manage and Sign in leave the story, so it keeps them to itself.
function Host(props: { children: JSX.Element }) {
  const context = Object.create(usePlugin(), {
    system: { value: { openExternal: () => undefined } },
    layout: { value: { settings: () => undefined } },
  })

  return (
    <PluginContext.Provider value={context}>
      <SettingsPanel>{props.children}</SettingsPanel>
    </PluginContext.Provider>
  )
}

const story = (value: GoServer) => ({
  render: () => (
    <Host>
      <GoPage server={() => value} />
    </Host>
  ),
})

export default {
  title: "App/Plugins/OpenCode Go",
  id: "plugins-go",
  parameters: {
    docs: {
      description: {
        component: "The OpenCode Go settings page in each account state, from local fixtures.",
      },
    },
  },
}

/** Signed out of OpenCode: what Go is, Subscribe, and Sign in. */
export const SignedOut = story(server({ limits: null }))

/** Signed in to a workspace without Go. */
export const NotSubscribed = story(server({ limits: { workspace, budgets: [] } }))

/** A Go subscriber, with one window at its limit. */
export const Subscribed = story(server({ limits: subscribed }))

/** The first load, before the server answers. */
export const Loading = story(server({ limits: undefined, sync: () => new Promise(() => undefined) }))

/** The load failed and nothing is cached: the pitch with a quiet retry. */
export const Failed = story(server({ limits: undefined, sync: () => Promise.reject(new Error("offline")) }))
