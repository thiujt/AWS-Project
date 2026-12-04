export const NAMESPACE = 'AQIPipeline';

const UNITS = { USAQI: 'None', CitiesFailed: 'Count', DataAgeMinutes: 'None' };

/**
 * Build one CloudWatch Embedded Metric Format line.
 * An empty dimension set is written as [[]] (metric without dimensions).
 */
export function emfLine({ metrics, dimensions = {}, timestamp = Date.now(), namespace = NAMESPACE }) {
  return JSON.stringify({
    _aws: {
      Timestamp: timestamp,
      CloudWatchMetrics: [
        {
          Namespace: namespace,
          Dimensions: [Object.keys(dimensions)],
          Metrics: Object.keys(metrics).map((name) => ({ Name: name, Unit: UNITS[name] ?? 'None' })),
        },
      ],
    },
    ...dimensions,
    ...metrics,
  });
}

/**
 * EMF must be a raw JSON line on stdout. console.log in Lambda adds a prefix
 * (timestamp, request id, level), which CloudWatch would not parse as EMF.
 */
export function writeEmf(line) {
  process.stdout.write(line + '\n');
}
