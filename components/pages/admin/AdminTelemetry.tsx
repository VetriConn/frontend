"use client";

import { useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import {
  HiOutlineGlobeAlt,
  HiOutlineArrowTrendingUp,
  HiOutlineCursorArrowRays,
  HiOutlineServerStack,
  HiOutlineUsers,
} from "react-icons/hi2";
import { CustomDropdown } from "@/components/ui/CustomDropdown";
import {
  useAdminTelemetry,
  TELEMETRY_RANGES,
  DEFAULT_TELEMETRY_RANGE,
} from "@/hooks/useAdminTelemetry";
import {
  AdminPageHeader,
  AdminBackLink,
  AdminTable,
  AdminTableHead,
  AdminTableTh,
  AdminTableBody,
  AdminTableRow,
  AdminTableTd,
  AdminLoadError,
} from "./AdminTablePanel";
import { ADMIN_PANEL_SURFACE } from "@/components/ui/panelStyles";
import BarList from "./charts/BarList";
import TimeSeries from "./charts/TimeSeries";
import type { TelemetryCount } from "@/lib/api/telemetry";

const Section = ({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  children: React.ReactNode;
}) => (
  <section
    className={`${ADMIN_PANEL_SURFACE} shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 md:p-6`}
  >
    <div className="flex items-start gap-2.5 mb-5">
      <Icon className="w-5 h-5 text-gray-400 mt-0.5 shrink-0" />
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-gray-900">{title}</h2>
        {description && (
          <p className="text-xs text-gray-500 mt-0.5">{description}</p>
        )}
      </div>
    </div>
    {children}
  </section>
);

/** One headline number. A stat tile, not a chart: there is nothing to compare. */
const Stat = ({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) => (
  <div className="rounded-xl border border-gray-200/80 bg-gray-50/60 px-4 py-3">
    <p className="text-xs text-gray-500">{label}</p>
    <p className="mt-1 text-2xl font-bold tabular-nums text-gray-900">{value}</p>
    {hint && <p className="mt-0.5 text-xs text-gray-500">{hint}</p>}
  </div>
);

const Grid = ({ children }: { children: React.ReactNode }) => (
  <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-6">
    {children}
  </div>
);

const Block = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <div>
    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
      {title}
    </p>
    {children}
  </div>
);

const sumOf = (rows: TelemetryCount[]) =>
  rows.reduce((acc, r) => acc + r.count, 0);

/**
 * Whether a breakdown holds anything worth drawing.
 *
 * A facet over a field nobody populates still returns one row, keyed null,
 * carrying every event. Counting rows or summing counts both say "there is
 * data"; the honest test is whether any row has a real key. Country on
 * Render is exactly this: one "(unknown) 100%" bar that reads as a finding
 * and is actually a missing header.
 */
const hasRealKeys = (rows: TelemetryCount[]) =>
  rows.some((r) => r.key !== null && r.key !== "");

/** The codes the API reports. Anything else is shown as it arrives. */
const CODES = [
  "authenticated",
  "anonymous",
  "invalid_token",
  "desktop",
  "mobile",
  "bot",
  "unknown",
  "direct",
  "internal",
  "search",
  "social",
  "email",
  "paid",
  "campaign",
  "referral",
  "user",
  "admin",
] as const;

const AdminTelemetry = () => {
  const t = useTranslations("Admin.content.telemetry");
  const format = useFormatter();
  const num = (n: number) => format.number(n);
  const percent = (value: number) =>
    format.number(value / 100, { style: "percent" });
  const coded = (rows: TelemetryCount[]) =>
    rows.map((row) => {
      const code = CODES.find((candidate) => candidate === row.key);
      return code ? { ...row, key: t(`codes.${code}`) } : row;
    });
  const [range, setRange] = useState<string>(DEFAULT_TELEMETRY_RANGE);
  const { summary, isLoading, isError, mutate } = useAdminTelemetry(range);

  const requests = summary?.requests;
  const visits = summary?.visits;

  const uniqueVisitors = requests
    ? sumOf(requests.unique_visitors_by_auth_state)
    : 0;
  const authedRequests =
    requests?.by_auth_state.find((r) => r.key === "authenticated")?.count ?? 0;
  const signedInShare =
    requests && requests.total > 0
      ? Math.round((authedRequests / requests.total) * 100)
      : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <AdminBackLink href="/admin/team">{t("backToTeam")}</AdminBackLink>

      <AdminPageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <div className="w-44">
            <CustomDropdown
              name="telemetry-range"
              label={t("window")}
              hideHeader
              value={range}
              onChange={setRange}
              options={TELEMETRY_RANGES.map((r) => ({
                value: r.value,
                label: t("range", { days: r.value }),
              }))}
              placeholder={t("range", { days: DEFAULT_TELEMETRY_RANGE })}
            />
          </div>
        }
      />

      {isLoading && (
        <div className="space-y-6">
          {[0, 1].map((i) => (
            <div key={i} className={`${ADMIN_PANEL_SURFACE} p-6 space-y-3`}>
              <div className="h-4 w-1/4 bg-gray-100 rounded animate-shimmer" />
              <div className="h-40 w-full bg-gray-100 rounded animate-shimmer" />
            </div>
          ))}
        </div>
      )}

      {!isLoading && isError && (
        <div className={`${ADMIN_PANEL_SURFACE} p-6`}>
          <AdminLoadError what={t("loadErrorWhat")} onRetry={() => mutate()} />
        </div>
      )}

      {!isLoading && !isError && summary && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Stat label={t("apiRequests")} value={num(requests?.total ?? 0)} />
            <Stat
              label={t("uniqueVisitors")}
              value={num(uniqueVisitors)}
              hint={t("uniqueVisitorsHint")}
            />
            <Stat
              label={t("signedIn")}
              value={percent(signedInShare)}
              hint={t("signedInHint")}
            />
            <Stat label={t("landingVisits")} value={num(visits?.total ?? 0)} />
          </div>

          <Section
            icon={HiOutlineArrowTrendingUp}
            title={t("overTimeTitle")}
            description={t("overTimeBody")}
          >
            <TimeSeries rows={requests?.daily ?? []} label={t("requestsSeries")} />
          </Section>

          {/* Visits are the half that needs the landing beacon. Saying so
              beats rendering four empty panels and letting the reader guess
              whether the product has no traffic or the beacon is not wired. */}
          <Section
            icon={HiOutlineCursorArrowRays}
            title={t("sourcesTitle")}
            description={t("sourcesBody")}
          >
            {(visits?.total ?? 0) === 0 ? (
              <p className="text-sm text-gray-500">
                {t("noVisits")}
              </p>
            ) : (
              <div className="space-y-6">
                <TimeSeries rows={visits?.daily ?? []} label={t("visitsSeries")} />
                <Grid>
                  <Block title={t("channel")}>
                    <BarList
                      rows={coded(visits?.by_channel ?? [])}
                      total={visits?.total}
                    />
                  </Block>
                  <Block title={t("referrer")}>
                    <BarList
                      rows={visits?.top_referrers ?? []}
                      total={visits?.total}
                      nullLabel={t("direct")}
                    />
                  </Block>
                  <Block title={t("campaignSource")}>
                    <BarList
                      rows={visits?.top_utm_sources ?? []}
                      total={visits?.total}
                      nullLabel={t("noCampaign")}
                    />
                  </Block>
                  <Block title={t("campaign")}>
                    <BarList
                      rows={visits?.top_utm_campaigns ?? []}
                      total={visits?.total}
                      nullLabel={t("noCampaign")}
                    />
                  </Block>
                  <Block title={t("landingPage")}>
                    <BarList
                      rows={visits?.top_landing_paths ?? []}
                      total={visits?.total}
                    />
                  </Block>
                  <Block title={t("device")}>
                    <BarList
                      rows={coded(visits?.by_client ?? [])}
                      total={visits?.total}
                    />
                  </Block>
                </Grid>
              </div>
            )}
          </Section>

          <Section
            icon={HiOutlineUsers}
            title={t("whoTitle")}
            description={t("whoBody")}
          >
            <Grid>
              <Block title={t("authState")}>
                <BarList
                  rows={coded(requests?.by_auth_state ?? [])}
                  total={requests?.total}
                />
              </Block>
              <Block title={t("role")}>
                <BarList
                  rows={coded(requests?.by_role ?? [])}
                  total={requests?.total}
                  nullLabel={t("signedOut")}
                />
              </Block>
              <Block title={t("device")}>
                <BarList
                  rows={coded(requests?.by_client ?? [])}
                  total={requests?.total}
                />
              </Block>
              <Block title={t("callingOrigin")}>
                <BarList
                  rows={requests?.by_origin ?? []}
                  total={requests?.total}
                  nullLabel={t("noOrigin")}
                />
              </Block>
            </Grid>
          </Section>

          <Section
            icon={HiOutlineServerStack}
            title={t("routesTitle")}
            description={t("routesBody")}
          >
            {(requests?.top_routes.length ?? 0) === 0 ? (
              <p className="text-sm text-gray-500">
                {t("noRequests")}
              </p>
            ) : (
              <div className="-mx-5 md:-mx-6 overflow-x-auto">
                <AdminTable>
                  <AdminTableHead>
                    <AdminTableTh>{t("route")}</AdminTableTh>
                    <AdminTableTh>{t("calls")}</AdminTableTh>
                    <AdminTableTh>{t("signedIn")}</AdminTableTh>
                    <AdminTableTh>{t("anonymous")}</AdminTableTh>
                    <AdminTableTh>{t("average")}</AdminTableTh>
                  </AdminTableHead>
                  <AdminTableBody>
                    {(requests?.top_routes ?? []).map((r) => (
                      <AdminTableRow key={`${r.method} ${r.route}`}>
                        <AdminTableTd>
                          <span className="font-mono text-xs text-gray-500 mr-2">
                            {r.method}
                          </span>
                          <span className="text-gray-900">{r.route}</span>
                        </AdminTableTd>
                        <AdminTableTd className="tabular-nums whitespace-nowrap">
                          {num(r.count)}
                        </AdminTableTd>
                        <AdminTableTd className="tabular-nums whitespace-nowrap text-gray-600">
                          {num(r.authenticated)}
                        </AdminTableTd>
                        <AdminTableTd className="tabular-nums whitespace-nowrap text-gray-600">
                          {num(r.anonymous)}
                        </AdminTableTd>
                        {/* Server time only, and it excludes the queue and
                            the network, so it is a floor on what the caller
                            actually waited. */}
                        <AdminTableTd className="tabular-nums whitespace-nowrap text-gray-600">
                          {format.number(r.avg_ms, {
                            style: "unit",
                            unit: "millisecond",
                          })}
                        </AdminTableTd>
                      </AdminTableRow>
                    ))}
                  </AdminTableBody>
                </AdminTable>
              </div>
            )}
          </Section>

          <Section
            icon={HiOutlineGlobeAlt}
            title={t("countryTitle")}
            description={t("countryBody")}
          >
            {!hasRealKeys(requests?.by_country ?? []) ? (
              <p className="text-sm text-gray-500">
                {t("noCountry")}
              </p>
            ) : (
              <BarList
                rows={requests?.by_country ?? []}
                total={requests?.total}
                nullLabel={t("unknownCountry")}
              />
            )}
          </Section>
        </>
      )}
    </div>
  );
};

export default AdminTelemetry;
