export default {
  base: '/examples',
  paths: [
    ['Examples', [
      ['Forms', 'forms', [
        ['Large Form', 'form_large'],
        ['Small Form', 'form_small'],
        ['Time Form', 'form_times'],
        ['Richtext Form', 'form_richtext', { reload: true }],
      ]],
      ['Files', 'files', [
        ['Uploads', 'uploads'],
      ]],
      ['Components', 'components', [
        ['Alerts', 'alerts'],
        ['Alert Boxes', 'alert_boxes'],
        ['Buttons', 'buttons'],
        ['Inputs', 'inputs'],
        ['Load More', 'load_more'],
        ['User', 'user'],
        ['Other', 'other'],
      ]],
      ['Tables', 'tables', [
        ['Static Table', 'table_static'],
        ['Dynamic Table', 'table_dynamic'],
      ]],
    ]],
  ],
};
