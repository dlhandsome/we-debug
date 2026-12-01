module.exports = Behavior({
  properties: {
    props: {
      type: Object,
      value: {}
    }
  },
  methods: {
    close(result) {
      this.triggerEvent('close', { result });
    }
  }
});
