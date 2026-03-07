import { render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import LongPutPage from '../page'

// ── helpers ────────────────────────────────────────────────────────────────

function renderPage() {
  return render(<LongPutPage />)
}

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

// ── smoke: page renders ─────────────────────────────────────────────────────

describe('LongPutPage — smoke', () => {
  it('renders panel title', () => {
    renderPage()
    expect(screen.getByText('Long Put')).toBeInTheDocument()
  })

  it('renders all input labels', () => {
    renderPage()
    expect(screen.getByText(/近月台指期/)).toBeInTheDocument()
    expect(screen.getByText(/履約價/)).toBeInTheDocument()
    expect(screen.getByText(/市場權利金/)).toBeInTheDocument()
    expect(screen.getByText(/距到期日數/)).toBeInTheDocument()
    expect(screen.getByText(/手續費/)).toBeInTheDocument()
  })
})

// ── error UI ────────────────────────────────────────────────────────────────

describe('LongPutPage — error UI', () => {
  it('顯示 engine 回傳的錯誤訊息', async () => {
    vi.mock('../compute', () => ({
      computeLongPut: vi.fn(() => ({
        ok: false,
        message: 'IV 反推失敗，請確認輸入值合理',
      })),
    }))

    const { default: Page } = await import('../page')
    render(<Page />)

    expect(screen.getByText('IV 反推失敗，請確認輸入值合理')).toBeInTheDocument()
  })

  it('錯誤狀態下不渲染 KPI 卡片', async () => {
    vi.mock('../compute', () => ({
      computeLongPut: vi.fn(() => ({
        ok: false,
        message: 'IV 反推失敗，請確認輸入值合理',
      })),
    }))

    const { default: Page } = await import('../page')
    render(<Page />)

    expect(screen.queryByText('所需資本')).not.toBeInTheDocument()
    expect(screen.queryByText('最大損失')).not.toBeInTheDocument()
  })

  it('錯誤狀態下不渲染圖表', async () => {
    vi.mock('../compute', () => ({
      computeLongPut: vi.fn(() => ({
        ok: false,
        message: 'IV 反推失敗，請確認輸入值合理',
      })),
    }))

    const { default: Page } = await import('../page')
    render(<Page />)

    expect(screen.queryByText('P&L 分析')).not.toBeInTheDocument()
  })
})
