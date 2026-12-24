export const DEFAULT_TRANSACTIONS = [
  { id: 'tx-1', data: 'Alice pays Bob 10 BTC' },
  { id: 'tx-2', data: 'Bob pays Charlie 5 BTC' },
  { id: 'tx-3', data: 'Charlie pays David 2 BTC' },
  { id: 'tx-4', data: 'David pays Eve 1 BTC' },
];

export const PRESET_POOL = [
  'Alice pays Bob 10 BTC',
  'Bob pays Charlie 5 BTC',
  'Charlie pays David 2 BTC',
  'David pays Eve 1 BTC',
  'Eve pays Frank 0.75 BTC',
  'Frank pays Grace 0.5 BTC',
  'Grace pays Heidi 1.25 BTC',
  'Heidi pays Ivan 3.4 BTC',
];

export function createPresetTransactions(count) {
  const safeCount = Math.max(0, Math.min(count, PRESET_POOL.length));
  return PRESET_POOL.slice(0, safeCount).map((data, index) => ({
    id: `tx-${index + 1}`,
    data,
  }));
}
