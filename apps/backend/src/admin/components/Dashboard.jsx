import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';

const COLORS = {
  primary: '#7028e4',
  primaryDark: '#4F46E5',
  primarySoft: '#b088f9',
  accent: '#06B6D4',
  success: '#059669',
  successSoft: '#D1FAE5',
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  info: '#2563EB',
  infoSoft: '#DBEAFE',
  violet: '#7C3AED',
  violetSoft: '#F3E8FF',
  teal: '#0891B2',
  tealSoft: '#CFFAFE',
  surface: '#FFFFFF',
  bg: '#F4F5FB',
  text: '#111827',
  muted: '#6B7280',
  border: '#E5E7EB',
  borderSoft: '#F3F4F6',
};

const cardShell = {
  backgroundColor: COLORS.surface,
  padding: '20px',
  borderRadius: '14px',
  boxShadow: '0 1px 3px rgba(17, 24, 39, 0.06), 0 1px 2px rgba(17, 24, 39, 0.04)',
  border: `1px solid ${COLORS.border}`,
};

const sectionTitle = {
  margin: '0 0 16px 0',
  fontSize: '15px',
  fontWeight: 700,
  color: COLORS.text,
  letterSpacing: '-0.2px',
};

const getTodayStr = () => new Date().toISOString().split('T')[0];

const getDaysAgoStr = (days) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0];
};

const formatEGP = (val) =>
  `${Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })} EGP`;

const formatNumber = (val) => Number(val || 0).toLocaleString();

const formatDateTime = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatTime = (val) => {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

const GrowthBadge = ({ rate, neutralLabel = 'no change', invert = false }) => {
  const r = Number(rate || 0);
  const isPositive = invert ? r < 0 : r > 0;
  const isNegative = invert ? r > 0 : r < 0;

  let color = COLORS.muted;
  let bgColor = COLORS.borderSoft;
  let label = r === 0 ? neutralLabel : `${r > 0 ? '+' : ''}${r}%`;
  let arrow = '→';

  if (isPositive) {
    color = COLORS.success;
    bgColor = COLORS.successSoft;
    arrow = '↑';
  } else if (isNegative) {
    color = COLORS.danger;
    bgColor = COLORS.dangerSoft;
    arrow = '↓';
  }

  return (
    <span
      style={{
        backgroundColor: bgColor,
        color,
        padding: '2px 8px',
        borderRadius: '999px',
        fontSize: '11px',
        fontWeight: 700,
        marginLeft: '8px',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '4px',
        verticalAlign: 'middle',
      }}
    >
      <span>{arrow}</span>
      <span>{label}</span>
    </span>
  );
};

const StatCard = ({ label, value, valueColor = COLORS.text, growth, hint, invertGrowth }) => (
  <div style={cardShell}>
    <div
      style={{
        fontSize: '12px',
        color: COLORS.muted,
        textTransform: 'uppercase',
        letterSpacing: '0.6px',
        fontWeight: 600,
      }}
    >
      {label}
    </div>
    <div style={{ display: 'flex', alignItems: 'center', marginTop: '10px', flexWrap: 'wrap' }}>
      <span style={{ fontSize: '24px', fontWeight: 800, color: valueColor, letterSpacing: '-0.3px' }}>
        {value}
      </span>
      {typeof growth === 'number' && <GrowthBadge rate={growth} invert={invertGrowth} />}
    </div>
    {hint && (
      <div style={{ fontSize: '11px', color: '#9CA3AF', marginTop: '8px' }}>{hint}</div>
    )}
  </div>
);

const Stars = ({ rating, size = 14 }) => {
  const full = Math.floor(rating);
  const hasHalf = rating - full >= 0.5;
  const total = 5;
  const items = [];
  for (let i = 0; i < total; i += 1) {
    let fill = '#E5E7EB';
    if (i < full) fill = '#F59E0B';
    else if (i === full && hasHalf) fill = '#FBBF24';
    items.push(
      <span key={i} style={{ color: fill, fontSize: `${size}px`, lineHeight: 1 }}>
        ★
      </span>
    );
  }
  return <span style={{ display: 'inline-flex', gap: '1px' }}>{items}</span>;
};

const Dashboard = () => {
  const [startDate, setStartDate] = useState(getDaysAgoStr(7));
  const [endDate, setEndDate] = useState(getTodayStr());
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [hoveredDay, setHoveredDay] = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(null);
  const intervalRef = useRef(null);

  const fetchStats = useCallback((start, end, { silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    fetch(`/admin-api/dashboard-stats?startDate=${start}&endDate=${end}`, {
      credentials: 'same-origin',
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error(`Server responded with status ${res.status}`);
        }
        return res.json();
      })
      .then((data) => {
        setStats(data);
        setError(null);
        setLastUpdated(new Date());
      })
      .catch((err) => {
        console.error('Failed to fetch dashboard stats', err);
        setError('Could not load statistics. Please make sure the database is running and you are signed in.');
      })
      .finally(() => {
        setLoading(false);
        setRefreshing(false);
      });
  }, []);

  useEffect(() => {
    fetchStats(startDate, endDate);
  }, [startDate, endDate, fetchStats]);

  useEffect(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (autoRefresh) {
      intervalRef.current = setInterval(() => {
        fetchStats(startDate, endDate, { silent: true });
      }, 30000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [autoRefresh, startDate, endDate, fetchStats]);

  const handlePresetClick = (presetType) => {
    if (presetType === '7d') {
      setStartDate(getDaysAgoStr(7));
      setEndDate(getTodayStr());
    } else if (presetType === '30d') {
      setStartDate(getDaysAgoStr(30));
      setEndDate(getTodayStr());
    } else if (presetType === '90d') {
      setStartDate(getDaysAgoStr(90));
      setEndDate(getTodayStr());
    } else if (presetType === 'month') {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
      setStartDate(start);
      setEndDate(getTodayStr());
    } else if (presetType === 'ytd') {
      const now = new Date();
      const start = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
      setStartDate(start);
      setEndDate(getTodayStr());
    }
  };

  const dailyTrend = stats?.extra?.dailyTrend || [];
  const maxDailyRevenue = useMemo(
    () => Math.max(...dailyTrend.map((d) => d.revenue || 0), 1),
    [dailyTrend]
  );
  const maxDailyOrders = useMemo(
    () => Math.max(...dailyTrend.map((d) => d.ordersCount || 0), 1),
    [dailyTrend]
  );

  const totalUserRoles =
    (stats?.extra?.userRoles?.consumer || 0) + (stats?.extra?.userRoles?.chef || 0);
  const consumerPercentage =
    totalUserRoles > 0
      ? ((stats?.extra?.userRoles?.consumer || 0) / totalUserRoles) * 100
      : 0;
  const chefPercentage =
    totalUserRoles > 0 ? ((stats?.extra?.userRoles?.chef || 0) / totalUserRoles) * 100 : 0;

  const exportUrl = (kind) =>
    `/admin-api/export/${kind}.csv?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`;

  const orderStatusEntries = [
    { label: 'Pending', key: 'pending', color: COLORS.warning, bgColor: COLORS.warningSoft },
    { label: 'Confirmed', key: 'confirmed', color: COLORS.info, bgColor: COLORS.infoSoft },
    { label: 'Preparing', key: 'preparing', color: COLORS.violet, bgColor: COLORS.violetSoft },
    {
      label: 'Out for Delivery',
      key: 'out_for_delivery',
      color: COLORS.teal,
      bgColor: COLORS.tealSoft,
    },
    { label: 'Delivered', key: 'delivered', color: COLORS.success, bgColor: COLORS.successSoft },
    { label: 'Cancelled', key: 'cancelled', color: COLORS.danger, bgColor: COLORS.dangerSoft },
  ];

  const recentReviews = stats?.extra?.ratings?.recent || [];
  const topCategories = stats?.extra?.topCategories || [];
  const topGovernorates = stats?.extra?.topGovernorates || [];
  const topChefs = stats?.extra?.topChefs || [];
  const topKitchens = stats?.extra?.topKitchens || [];

  const maxCategoryRevenue = useMemo(
    () => Math.max(...topCategories.map((c) => c.revenue || 0), 1),
    [topCategories]
  );
  const maxGovernorateRevenue = useMemo(
    () => Math.max(...topGovernorates.map((g) => g.revenue || 0), 1),
    [topGovernorates]
  );

  return (
    <div
      style={{
        padding: '24px',
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif",
        backgroundColor: COLORS.bg,
        minHeight: '100vh',
        color: COLORS.text,
      }}
    >
      <style>{`
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.5; } }
        .khalty-btn { padding: 8px 14px; background-color: ${COLORS.borderSoft}; border: 1px solid ${COLORS.border}; border-radius: 8px; font-size: 12px; font-weight: 600; color: #4B5563; cursor: pointer; transition: all 0.15s ease; outline: none; text-decoration: none; display: inline-flex; align-items: center; gap: 6px; }
        .khalty-btn:hover { background-color: ${COLORS.border}; transform: translateY(-1px); }
        .khalty-btn-primary { background-color: ${COLORS.primary}; color: white; border-color: ${COLORS.primary}; }
        .khalty-btn-primary:hover { background-color: ${COLORS.primaryDark}; border-color: ${COLORS.primaryDark}; }
      `}</style>

      <div
        style={{
          background: 'linear-gradient(135deg, #7028e4 0%, #4F46E5 50%, #e0c3fc 100%)',
          padding: '28px 32px',
          borderRadius: '18px',
          color: '#FFFFFF',
          boxShadow: '0 10px 25px -5px rgba(112, 40, 228, 0.35)',
          marginBottom: '20px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800, letterSpacing: '-0.6px' }}>
              Khalty Operations Dashboard
            </h1>
            <p style={{ margin: '6px 0 0 0', opacity: 0.92, fontSize: '14px' }}>
              Real-time business intelligence for orders, kitchens, chefs, and revenue.
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '4px' }}>
            {lastUpdated && (
              <div style={{ fontSize: '11px', opacity: 0.85, display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                <span
                  style={{
                    width: '8px',
                    height: '8px',
                    borderRadius: '50%',
                    backgroundColor: refreshing ? '#FBBF24' : '#22C55E',
                    animation: refreshing ? 'pulse 1s infinite' : 'none',
                    display: 'inline-block',
                  }}
                />
                Updated {formatTime(lastUpdated)}
              </div>
            )}
            <label style={{ fontSize: '12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
              <input
                type="checkbox"
                checked={autoRefresh}
                onChange={(e) => setAutoRefresh(e.target.checked)}
                style={{ accentColor: '#fff' }}
              />
              Auto-refresh every 30s
            </label>
          </div>
        </div>
        <div
          style={{
            position: 'absolute',
            top: '-50%',
            right: '-10%',
            width: '320px',
            height: '320px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.08)',
            zIndex: 1,
          }}
        />
      </div>

      <div
        style={{
          ...cardShell,
          padding: '16px 20px',
          marginBottom: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: COLORS.muted,
                marginBottom: '4px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              Start Date
            </span>
            <input
              type="date"
              value={startDate}
              max={endDate}
              onChange={(e) => setStartDate(e.target.value)}
              style={{
                padding: '8px 12px',
                border: `1px solid ${COLORS.border}`,
                borderRadius: '8px',
                fontSize: '13px',
                outline: 'none',
                color: '#374151',
                background: '#fff',
              }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span
              style={{
                fontSize: '11px',
                fontWeight: 700,
                color: COLORS.muted,
                marginBottom: '4px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
              }}
            >
              End Date
            </span>
            <input
              type="date"
              value={endDate}
              min={startDate}
              max={getTodayStr()}
              onChange={(e) => setEndDate(e.target.value)}
              style={{
                padding: '8px 12px',
                border: `1px solid ${COLORS.border}`,
                borderRadius: '8px',
                fontSize: '13px',
                outline: 'none',
                color: '#374151',
                background: '#fff',
              }}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
          {[
            { label: '7D', value: '7d' },
            { label: '30D', value: '30d' },
            { label: '90D', value: '90d' },
            { label: 'MTD', value: 'month' },
            { label: 'YTD', value: 'ytd' },
          ].map((preset, idx) => (
            <button key={idx} onClick={() => handlePresetClick(preset.value)} className="khalty-btn">
              {preset.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => fetchStats(startDate, endDate, { silent: true })}
            className="khalty-btn"
            disabled={refreshing}
            title="Refresh data"
          >
            {refreshing ? 'Refreshing…' : '⟳ Refresh'}
          </button>
          <div style={{ width: '1px', height: '20px', backgroundColor: COLORS.border, margin: '0 4px' }} />
          <a className="khalty-btn" href={exportUrl('orders')} target="_blank" rel="noreferrer">
            ↓ Orders CSV
          </a>
          <a className="khalty-btn" href={exportUrl('users')} target="_blank" rel="noreferrer">
            ↓ Users CSV
          </a>
          <a className="khalty-btn" href={exportUrl('kitchens')} target="_blank" rel="noreferrer">
            ↓ Kitchens CSV
          </a>
        </div>
      </div>

      {loading ? (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '320px',
          }}
        >
          <div
            style={{
              border: '4px solid #f3f3f3',
              borderTop: `4px solid ${COLORS.primary}`,
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              animation: 'spin 1s linear infinite',
            }}
          />
          <p style={{ marginTop: '14px', fontWeight: 500, color: COLORS.muted }}>
            Loading analytics for selected range…
          </p>
        </div>
      ) : error ? (
        <div
          style={{
            backgroundColor: COLORS.dangerSoft,
            border: `1px solid #FCA5A5`,
            borderRadius: '10px',
            padding: '16px',
            color: '#991B1B',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>Analytics Error</h3>
          <p style={{ margin: '6px 0 0 0', fontSize: '13px' }}>{error}</p>
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
              gap: '14px',
              marginBottom: '20px',
            }}
          >
            <StatCard
              label="Total Users"
              value={formatNumber(stats?.users?.total)}
              growth={stats?.users?.increaseRate}
              hint="vs start of period"
            />
            <StatCard
              label="New Users"
              value={formatNumber(stats?.extra?.newUsers?.current)}
              growth={stats?.extra?.newUsers?.growth}
              hint={`${formatNumber(stats?.extra?.newUsers?.previous)} prev. period`}
            />
            <StatCard
              label="Active Kitchens"
              value={formatNumber(stats?.kitchens?.totalActive)}
              growth={stats?.kitchens?.increaseRate}
              hint="vs start of period"
            />
            <StatCard
              label="Active Chefs"
              value={formatNumber(stats?.extra?.activeChefs)}
              hint="Chefs with ≥1 delivered order"
            />
            <StatCard
              label="Completed Orders"
              value={formatNumber(stats?.orders?.completed)}
              valueColor={COLORS.success}
              growth={stats?.orders?.increaseRate}
              hint="vs preceding period"
            />
            <StatCard
              label="Cancellation Rate"
              value={`${stats?.extra?.cancellationRate?.current ?? 0}%`}
              valueColor={
                (stats?.extra?.cancellationRate?.current ?? 0) > 10
                  ? COLORS.danger
                  : COLORS.text
              }
              growth={
                (stats?.extra?.cancellationRate?.current ?? 0) -
                (stats?.extra?.cancellationRate?.previous ?? 0)
              }
              invertGrowth
              hint={`${formatNumber(stats?.extra?.cancellationRate?.currentCount)} of ${formatNumber(stats?.extra?.cancellationRate?.totalOrders)} placed`}
            />
            <StatCard
              label="Avg Order Value"
              value={formatEGP(stats?.extra?.aov)}
              valueColor={COLORS.primary}
              growth={stats?.extra?.aovGrowth}
              hint={`Prev: ${formatEGP(stats?.extra?.aovComparePeriod)}`}
            />
            <StatCard
              label="Platform Revenue"
              value={formatEGP(stats?.platformRevenue?.total)}
              valueColor={COLORS.primaryDark}
              growth={stats?.platformRevenue?.increaseRate}
              hint="vs preceding period"
            />
            <StatCard
              label="Delivery Revenue"
              value={formatEGP(stats?.deliveryRevenue?.total)}
              valueColor={COLORS.teal}
              growth={stats?.deliveryRevenue?.increaseRate}
              hint="vs preceding period"
            />
            <StatCard
              label="Avg Rating"
              value={
                stats?.extra?.ratings?.averageRating
                  ? `${stats.extra.ratings.averageRating} ★`
                  : '—'
              }
              valueColor="#F59E0B"
              hint={`${formatNumber(stats?.extra?.ratings?.totalReviews)} reviews in period`}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
              gap: '20px',
              marginBottom: '20px',
            }}
          >
            <div style={{ ...cardShell, padding: '22px' }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '14px',
                }}
              >
                <h3 style={sectionTitle}>Daily Revenue &amp; Orders</h3>
                <span
                  style={{
                    fontSize: '11px',
                    backgroundColor: COLORS.borderSoft,
                    padding: '4px 8px',
                    borderRadius: '6px',
                    color: COLORS.muted,
                    fontWeight: 600,
                  }}
                >
                  {dailyTrend.length} days
                </span>
              </div>

              <div
                style={{
                  minHeight: '44px',
                  backgroundColor: COLORS.borderSoft,
                  borderRadius: '10px',
                  padding: '8px 12px',
                  fontSize: '12px',
                  marginBottom: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: hoveredDay ? 'space-between' : 'center',
                  color: '#4B5563',
                  flexWrap: 'wrap',
                  gap: '8px',
                }}
              >
                {hoveredDay ? (
                  <>
                    <span>
                      <strong>Date:</strong> {hoveredDay.date}
                    </span>
                    <span>
                      <strong>Revenue:</strong> {formatEGP(hoveredDay.revenue)}
                    </span>
                    <span>
                      <strong>Orders:</strong> {hoveredDay.ordersCount}
                    </span>
                    <span>
                      <strong>Platform:</strong> {formatEGP(hoveredDay.platformRevenue)}
                    </span>
                    <span>
                      <strong>Delivery:</strong> {formatEGP(hoveredDay.deliveryRevenue)}
                    </span>
                  </>
                ) : (
                  <span style={{ fontStyle: 'italic', opacity: 0.8 }}>
                    Hover a bar to see details — bars = revenue, line = orders
                  </span>
                )}
              </div>

              <div
                style={{
                  position: 'relative',
                  height: '220px',
                  paddingBottom: '8px',
                  borderBottom: `1px solid ${COLORS.border}`,
                  overflowX: 'auto',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'flex-end',
                    justifyContent: 'flex-start',
                    height: '100%',
                    position: 'relative',
                    gap: '10px',
                    minWidth: '100%',
                  }}
                >
                  {dailyTrend.map((day, idx) => {
                    const heightPercent = `${Math.max(4, (day.revenue / maxDailyRevenue) * 100)}%`;
                    const isHovered = hoveredDay?.date === day.date;
                    return (
                      <div
                        key={idx}
                        onMouseEnter={() => setHoveredDay(day)}
                        onMouseLeave={() => setHoveredDay(null)}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          minWidth: '32px',
                          flex: '1 0 auto',
                          cursor: 'pointer',
                          position: 'relative',
                          height: '100%',
                        }}
                      >
                        <div
                          style={{
                            width: '100%',
                            height: '100%',
                            display: 'flex',
                            alignItems: 'flex-end',
                            position: 'relative',
                          }}
                        >
                          <div
                            style={{
                              width: '100%',
                              height: heightPercent,
                              background: isHovered
                                ? `linear-gradient(180deg, ${COLORS.primaryDark} 0%, #818CF8 100%)`
                                : `linear-gradient(180deg, ${COLORS.primary} 0%, ${COLORS.primarySoft} 100%)`,
                              borderRadius: '6px 6px 0 0',
                              transition: 'all 0.2s ease',
                              boxShadow: isHovered
                                ? `0 4px 12px rgba(79, 70, 229, 0.4)`
                                : 'none',
                            }}
                          />
                          {day.ordersCount > 0 && (
                            <div
                              style={{
                                position: 'absolute',
                                bottom: `${(day.ordersCount / maxDailyOrders) * 100}%`,
                                left: '50%',
                                transform: 'translate(-50%, 50%)',
                                width: '8px',
                                height: '8px',
                                borderRadius: '50%',
                                backgroundColor: COLORS.accent,
                                border: '2px solid #fff',
                                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
                                pointerEvents: 'none',
                              }}
                              title={`${day.ordersCount} orders`}
                            />
                          )}
                        </div>
                        <div
                          style={{
                            fontSize: '10px',
                            color: '#9CA3AF',
                            marginTop: '6px',
                            fontWeight: 500,
                          }}
                        >
                          {day.date.substring(5)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '14px', marginTop: '10px', fontSize: '11px', color: COLORS.muted }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '2px',
                      background: `linear-gradient(180deg, ${COLORS.primary} 0%, ${COLORS.primarySoft} 100%)`,
                    }}
                  />
                  Revenue (EGP)
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '50%',
                      backgroundColor: COLORS.accent,
                      border: '2px solid #fff',
                    }}
                  />
                  Orders
                </span>
              </div>
            </div>

            <div style={{ ...cardShell, padding: '22px' }}>
              <h3 style={sectionTitle}>Order Status Breakdown</h3>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, 1fr)',
                  gap: '10px',
                }}
              >
                {orderStatusEntries.map((item, idx) => {
                  const count = stats?.extra?.orderStatusBreakdown?.[item.key] || 0;
                  const total = orderStatusEntries.reduce(
                    (sum, e) => sum + (stats?.extra?.orderStatusBreakdown?.[e.key] || 0),
                    0
                  );
                  const pct = total > 0 ? (count / total) * 100 : 0;
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '10px',
                        backgroundColor: item.bgColor,
                        color: item.color,
                        position: 'relative',
                        overflow: 'hidden',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          marginBottom: '6px',
                        }}
                      >
                        <span style={{ fontSize: '12px', fontWeight: 700 }}>{item.label}</span>
                        <span style={{ fontSize: '18px', fontWeight: 800 }}>{count}</span>
                      </div>
                      <div
                        style={{
                          height: '4px',
                          borderRadius: '4px',
                          backgroundColor: 'rgba(255,255,255,0.6)',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${pct}%`,
                            backgroundColor: item.color,
                            transition: 'width 0.4s ease',
                          }}
                        />
                      </div>
                      <div style={{ fontSize: '10px', marginTop: '4px', opacity: 0.85 }}>
                        {pct.toFixed(1)}% of total
                      </div>
                    </div>
                  );
                })}
              </div>

              <div style={{ marginTop: '20px' }}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    color: COLORS.muted,
                    fontWeight: 600,
                    marginBottom: '8px',
                  }}
                >
                  <span>User Role Split</span>
                  <span>{totalUserRoles} Total</span>
                </div>
                <div
                  style={{
                    height: '14px',
                    display: 'flex',
                    borderRadius: '8px',
                    overflow: 'hidden',
                    backgroundColor: COLORS.borderSoft,
                  }}
                >
                  <div
                    style={{
                      width: `${consumerPercentage}%`,
                      backgroundColor: COLORS.primary,
                      transition: 'width 0.5s ease',
                    }}
                  />
                  <div
                    style={{
                      width: `${chefPercentage}%`,
                      backgroundColor: COLORS.accent,
                      transition: 'width 0.5s ease',
                    }}
                  />
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: '8px',
                    fontSize: '11px',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: COLORS.primary,
                      }}
                    />
                    Consumers: <strong>{stats?.extra?.userRoles?.consumer || 0}</strong> (
                    {consumerPercentage.toFixed(1)}%)
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                    <span
                      style={{
                        width: '8px',
                        height: '8px',
                        borderRadius: '50%',
                        backgroundColor: COLORS.accent,
                      }}
                    />
                    Chefs: <strong>{stats?.extra?.userRoles?.chef || 0}</strong> (
                    {chefPercentage.toFixed(1)}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
              gap: '20px',
              marginBottom: '20px',
            }}
          >
            <div style={{ ...cardShell, padding: '22px' }}>
              <h3 style={sectionTitle}>Top Performing Kitchens</h3>
              {topKitchens.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${COLORS.border}`, color: COLORS.muted, textAlign: 'left' }}>
                        <th style={{ padding: '8px 4px', fontWeight: 600 }}>Rank</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600 }}>Kitchen</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600, textAlign: 'center' }}>Orders</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600, textAlign: 'right' }}>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topKitchens.map((kitchen, index) => (
                        <tr key={index} style={{ borderBottom: `1px solid ${COLORS.borderSoft}` }}>
                          <td style={{ padding: '10px 4px', fontWeight: 700, color: index === 0 ? '#D97706' : '#4B5563' }}>
                            #{index + 1}
                          </td>
                          <td style={{ padding: '10px 4px', fontWeight: 500 }}>{kitchen.name}</td>
                          <td style={{ padding: '10px 4px', textAlign: 'center', color: '#374151' }}>
                            {kitchen.completedOrders}
                          </td>
                          <td style={{ padding: '10px 4px', textAlign: 'right', fontWeight: 700 }}>
                            {formatEGP(kitchen.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', color: '#9CA3AF', fontSize: '13px' }}>
                  No completed orders in selected range.
                </div>
              )}
            </div>

            <div style={{ ...cardShell, padding: '22px' }}>
              <h3 style={sectionTitle}>Top Chefs</h3>
              {topChefs.length > 0 ? (
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
                    <thead>
                      <tr style={{ borderBottom: `1px solid ${COLORS.border}`, color: COLORS.muted, textAlign: 'left' }}>
                        <th style={{ padding: '8px 4px', fontWeight: 600 }}>Rank</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600 }}>Chef</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600 }}>Kitchen</th>
                        <th style={{ padding: '8px 4px', fontWeight: 600, textAlign: 'right' }}>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {topChefs.map((row, index) => (
                        <tr key={index} style={{ borderBottom: `1px solid ${COLORS.borderSoft}` }}>
                          <td style={{ padding: '10px 4px', fontWeight: 700, color: index === 0 ? '#D97706' : '#4B5563' }}>
                            #{index + 1}
                          </td>
                          <td style={{ padding: '10px 4px', fontWeight: 500 }}>{row.chefName}</td>
                          <td style={{ padding: '10px 4px', color: COLORS.muted }}>{row.kitchenName}</td>
                          <td style={{ padding: '10px 4px', textAlign: 'right', fontWeight: 700 }}>
                            {formatEGP(row.revenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', color: '#9CA3AF', fontSize: '13px' }}>
                  No chef activity in selected range.
                </div>
              )}
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))',
              gap: '20px',
              marginBottom: '20px',
            }}
          >
            <div style={{ ...cardShell, padding: '22px' }}>
              <h3 style={sectionTitle}>Top Categories</h3>
              {topCategories.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {topCategories.map((cat, idx) => {
                    const pct = (cat.revenue / maxCategoryRevenue) * 100;
                    return (
                      <div key={idx}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '13px',
                            marginBottom: '4px',
                          }}
                        >
                          <span style={{ fontWeight: 600 }}>{cat.name}</span>
                          <span style={{ color: COLORS.muted }}>
                            {formatNumber(cat.unitsSold)} units · {formatEGP(cat.revenue)}
                          </span>
                        </div>
                        <div
                          style={{
                            height: '8px',
                            borderRadius: '4px',
                            backgroundColor: COLORS.borderSoft,
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: `linear-gradient(90deg, ${COLORS.primary} 0%, ${COLORS.accent} 100%)`,
                              transition: 'width 0.5s ease',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', color: '#9CA3AF', fontSize: '13px' }}>
                  No category sales in selected range.
                </div>
              )}
            </div>

            <div style={{ ...cardShell, padding: '22px' }}>
              <h3 style={sectionTitle}>Top Governorates</h3>
              {topGovernorates.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {topGovernorates.map((gov, idx) => {
                    const pct = (gov.revenue / maxGovernorateRevenue) * 100;
                    return (
                      <div key={idx}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: '13px',
                            marginBottom: '4px',
                          }}
                        >
                          <span style={{ fontWeight: 600 }}>{gov.governorate}</span>
                          <span style={{ color: COLORS.muted }}>
                            {formatNumber(gov.ordersCount)} orders · {formatEGP(gov.revenue)}
                          </span>
                        </div>
                        <div
                          style={{
                            height: '8px',
                            borderRadius: '4px',
                            backgroundColor: COLORS.borderSoft,
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: `linear-gradient(90deg, ${COLORS.teal} 0%, ${COLORS.accent} 100%)`,
                              transition: 'width 0.5s ease',
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ padding: '24px', textAlign: 'center', color: '#9CA3AF', fontSize: '13px' }}>
                  No geographic data in selected range.
                </div>
              )}
            </div>
          </div>

          <div style={{ ...cardShell, padding: '22px', marginBottom: '20px' }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '14px',
              }}
            >
              <h3 style={{ ...sectionTitle, marginBottom: 0 }}>Latest Customer Feedback</h3>
              {stats?.extra?.ratings?.averageRating > 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Stars rating={stats.extra.ratings.averageRating} />
                  <span style={{ fontSize: '13px', fontWeight: 700 }}>
                    {stats.extra.ratings.averageRating.toFixed(2)}
                  </span>
                  <span style={{ fontSize: '12px', color: COLORS.muted }}>
                    ({formatNumber(stats.extra.ratings.totalReviews)})
                  </span>
                </div>
              )}
            </div>
            {recentReviews.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {recentReviews.map((rev) => (
                  <div
                    key={rev.id}
                    style={{
                      borderLeft: `4px solid ${rev.rating >= 4 ? COLORS.success : rev.rating <= 2 ? COLORS.danger : COLORS.warning}`,
                      backgroundColor: COLORS.bg,
                      padding: '12px 14px',
                      borderRadius: '8px',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '4px',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <Stars rating={rev.rating} size={13} />
                        <span style={{ fontSize: '13px', fontWeight: 600 }}>
                          {rev.kitchenName || 'Unknown kitchen'}
                        </span>
                      </div>
                      <span style={{ fontSize: '11px', color: COLORS.muted }}>
                        {formatDateTime(rev.reviewedAt)}
                      </span>
                    </div>
                    {rev.comment ? (
                      <p style={{ margin: 0, fontSize: '13px', color: '#374151', lineHeight: 1.45 }}>
                        “{rev.comment}”
                      </p>
                    ) : (
                      <p style={{ margin: 0, fontSize: '12px', color: '#9CA3AF', fontStyle: 'italic' }}>
                        No comment provided.
                      </p>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ padding: '24px', textAlign: 'center', color: '#9CA3AF', fontSize: '13px' }}>
                No reviews in selected range.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default Dashboard;
