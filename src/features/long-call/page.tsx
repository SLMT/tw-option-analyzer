import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Divider from '@mui/material/Divider'
import Grid from '@mui/material/Grid'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Decimal from 'decimal.js'
import { useMemo, useState } from 'react'
import NumberField from '../../components/NumberField'
import PnlChart from '../../components/PnlChart'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { usePersistedStrategyState } from '../../hooks/usePersistedStrategyState'
import { computeLongCall } from './compute'
import { LONG_CALL_DEFAULTS, isLongCallFormValid, type LongCallFormValues } from './schema'

const STRATEGY_KEY = 'long-call'

function MetricRow({
  label,
  value,
  color,
}: {
  label: string
  value: string
  color?: 'success.main' | 'error.main' | 'text.primary'
}) {
  return (
    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', py: 0.75 }}>
      <Typography variant="body2" color="text.secondary">{label}</Typography>
      <Typography variant="body2" fontWeight={700} color={color ?? 'text.primary'}>
        {value}
      </Typography>
    </Box>
  )
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <Typography variant="h6" sx={{ mb: 1.5 }}>
      {children}
    </Typography>
  )
}

export default function LongCallPage() {
  const { state: form, setState: setForm, saveNow } = usePersistedStrategyState<LongCallFormValues>(
    STRATEGY_KEY,
    LONG_CALL_DEFAULTS,
  )

  const [currentDays, setCurrentDays] = useState<number>(Number(form.daysToExpiry))

  const debouncedForm = useDebouncedValue(form, 500)
  const debouncedCurrentDays = useDebouncedValue(currentDays, 100)

  const result = useMemo(() => {
    if (!isLongCallFormValid(debouncedForm)) return null
    return computeLongCall(debouncedForm, debouncedCurrentDays)
  }, [debouncedForm, debouncedCurrentDays])

  function handleField(field: keyof LongCallFormValues, raw: Decimal) {
    const next = { ...form, [field]: raw.toString() }
    setForm(next)
    if (field === 'daysToExpiry') setCurrentDays(raw.toNumber())
  }

  const errorMessage = result && !result.ok ? result.message : null
  const metrics = result?.ok ? result.metrics : null
  const curves = result?.ok ? result.curves : null
  const breakeven = metrics ? Number(metrics.breakeven) : undefined

  return (
    <Box>
      <Typography variant="h4" sx={{ mb: 3, fontWeight: 600 }}>Long Call</Typography>

      <Grid container spacing={2} alignItems="flex-start">

        {/* ── Left: Input Form ──────────────────────────────────────── */}
        <Grid size={{ xs: 12, md: 4 }}>
          <Card>
            <CardContent>
              <SectionTitle>市場參數</SectionTitle>
              <Stack spacing={2}>
                <NumberField
                  label="近月台指期（F）"
                  value={new Decimal(form.F || '0')}
                  onChange={v => handleField('F', v)}
                  onBlur={saveNow}
                  fullWidth
                  size="small"
                  invalidText="請輸入正數"
                />
                <NumberField
                  label="履約價（K）"
                  value={new Decimal(form.K || '0')}
                  onChange={v => handleField('K', v)}
                  onBlur={saveNow}
                  fullWidth
                  size="small"
                  invalidText="請輸入正數"
                />
                <NumberField
                  label="市場權利金（點）"
                  value={new Decimal(form.premium || '0')}
                  onChange={v => handleField('premium', v)}
                  onBlur={saveNow}
                  fullWidth
                  size="small"
                  invalidText="請輸入正數"
                />
                <NumberField
                  label="距到期日數"
                  value={new Decimal(form.daysToExpiry || '0')}
                  onChange={v => handleField('daysToExpiry', v)}
                  onBlur={saveNow}
                  fullWidth
                  size="small"
                  invalidText="請輸入非負數"
                />
                <NumberField
                  label="單向手續費（TWD/口）"
                  value={new Decimal(form.fee || '0')}
                  onChange={v => handleField('fee', v)}
                  onBlur={saveNow}
                  fullWidth
                  size="small"
                  invalidText="請輸入非負數"
                />
              </Stack>
            </CardContent>
          </Card>
        </Grid>

        {/* ── Right: Metrics + Chart ────────────────────────────────── */}
        <Grid size={{ xs: 12, md: 8 }}>
          <Stack spacing={2}>

            {errorMessage && (
              <Alert severity="error">{errorMessage}</Alert>
            )}

            {metrics && (
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Card>
                    <CardContent>
                      <SectionTitle>損益指標</SectionTitle>
                      <Divider sx={{ mb: 1 }} />
                      <MetricRow label="所需資本" value={`${metrics.capital} TWD`} />
                      <MetricRow label="最大損失" value={`${metrics.maxLoss} TWD`} color="error.main" />
                      <MetricRow label="最大收益" value="無上限" color="success.main" />
                      <MetricRow label="最大報酬率" value="無上限" color="success.main" />
                      <Divider sx={{ my: 1 }} />
                      <MetricRow label="損益平衡點" value={`${metrics.breakeven} 點`} />
                    </CardContent>
                  </Card>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Card>
                    <CardContent>
                      <SectionTitle>Greeks</SectionTitle>
                      <Divider sx={{ mb: 1 }} />
                      <MetricRow label="Delta (Δ)" value={metrics.delta} />
                      <MetricRow label="Gamma (Γ)" value={metrics.gamma} />
                      <MetricRow label="Vega (ν)" value={metrics.vega} />
                      <MetricRow label="Theta (Θ) / 日" value={metrics.theta} color="error.main" />
                    </CardContent>
                  </Card>
                </Grid>
              </Grid>
            )}

            {curves && (
              <Card>
                <CardContent>
                  <SectionTitle>P&amp;L 圖表</SectionTitle>
                  <Divider sx={{ mb: 2 }} />
                  <PnlChart
                    curves={curves}
                    currentF={Number(form.F)}
                    breakevens={breakeven !== undefined ? [breakeven] : undefined}
                    daysToExpiry={currentDays}
                    maxDaysToExpiry={Number(form.daysToExpiry)}
                    onDaysChange={setCurrentDays}
                  />
                </CardContent>
              </Card>
            )}

          </Stack>
        </Grid>

      </Grid>
    </Box>
  )
}
