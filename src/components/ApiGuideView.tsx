import { useEffect, useState } from 'react';
import { ApiHealthStatus, checkApiHealth } from '../services/busService';

export function ApiGuideView() {
  const [health, setHealth] = useState<ApiHealthStatus | null>(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    checkApiHealth().then((result) => {
      if (!active) return;
      setHealth(result);
      setChecked(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
          LTA DataMall v3 Serverless Proxy
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
          Serverless endpoints are configured under <code className="font-mono text-xs">/api</code> at the project root so your LTA <code className="font-mono text-xs">AccountKey</code> stays strictly on the server.
        </p>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl divide-y divide-slate-200 dark:divide-slate-800">
        <div className="p-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            01. Server Endpoint Health
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {!checked
              ? 'Checking /api/health...'
              : health
                ? `Endpoint online (${health.service} · LTA ${health.endpointVersion}) · LTA_ACCOUNT_KEY: ${
                    health.ltaConfigured
                      ? 'Configured (live timings active)'
                      : 'Not set yet (using local preview fallback)'
                  }`
                : 'Unable to reach /api/health.'}
          </p>
        </div>

        <div className="p-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            02. Add Your LTA Account Key
          </h2>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            Set <code className="font-mono text-xs px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded">LTA_ACCOUNT_KEY</code> in your server environment or Secrets panel. No key is hardcoded in source files or exposed to browser code.
          </p>
        </div>

        <div className="p-6">
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
            03. Available Serverless Routes
          </h2>
          <pre className="mt-3 p-4 bg-slate-950 text-slate-100 rounded-xl text-xs font-mono overflow-x-auto leading-relaxed">
{`GET /api/health
  -> Verifies server health and whether LTA_ACCOUNT_KEY is set.

GET /api/busarrival?BusStopCode=04121
GET /api/busarrival?BusStopCode=04121&ServiceNo=7
  -> Proxies https://datamall2.mytransport.sg/ltaodataservice/v3/BusArrival
     with AccountKey header and 20-second cache headers.`}
          </pre>
        </div>
      </div>
    </div>
  );
}
