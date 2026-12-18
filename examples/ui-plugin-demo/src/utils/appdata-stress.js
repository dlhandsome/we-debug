// 按需生成，避免把大 JSON 打进小程序包。
module.exports = function createAppDataStress() {
  let deepTree = { type: 'leaf', value: [null, true, { done: true }] };
  for (let depth = 1; depth <= 32; depth += 1) {
    deepTree = { depth, children: [{ kind: 'side', values: [depth, null, false] }, deepTree] };
  }

  const payload = '0123456789abcdef'.repeat(32);
  return {
    deepTree,
    records: Array.from({ length: 20000 }, (_, index) => ({
      id: `record-${index}`,
      active: index % 2 === 0,
      profile: { name: `测试用户 ${index}`, note: `${index}:${payload}` },
      events: [
        {
          type: 'create',
          detail: {
            tags: ['测试', '创建'],
            metrics: [
              [index, 0],
              [1, null]
            ]
          }
        },
        { type: 'update', detail: { changes: [{ field: 'active', before: false, after: true }] } },
        null
      ]
    })),
    longArray: Array.from({ length: 50000 }, (_, index) => index),
    wideObject: Object.fromEntries(
      Array.from({ length: 10000 }, (_, index) => [
        `field_${String(index).padStart(5, '0')}`,
        { index, values: [index, { even: index % 2 === 0 }] }
      ])
    ),
    edgeCases: { emptyArray: [], emptyObject: {}, mixed: [null, false, 0, '', { nested: [[]] }] }
  };
};
