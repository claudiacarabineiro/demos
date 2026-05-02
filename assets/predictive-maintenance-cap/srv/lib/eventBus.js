/**
 * In-Memory Event Bus with MQTT-style wildcard support.
 * Supports single-level wildcard '+' in topic patterns.
 * e.g. subscribe('factory/+/sensors') matches 'factory/machine1/sensors'
 */
class EventBus {
  constructor() {
    this.subscriptions = [];
  }

  /**
   * Subscribe to a topic pattern.
   * @param {string} pattern - MQTT-style pattern ('+' for single-level wildcard)
   * @param {function} callback - Called with (topic, data) on match
   */
  subscribe(pattern, callback) {
    this.subscriptions.push({ pattern, callback });
    console.log(`[EventBus] subscribed to pattern: ${pattern}`);
  }

  /**
   * Publish data to a topic. All matching subscribers are called synchronously.
   * @param {string} topic - Full topic string (no wildcards)
   * @param {object} data - Payload to deliver
   */
  publish(topic, data) {
    console.log(`[EventBus] published: ${topic}`);
    this.subscriptions.forEach(({ pattern, callback }) => {
      if (this._matches(pattern, topic)) {
        try {
          callback(topic, data);
        } catch (err) {
          console.error(`[EventBus] subscriber error on topic ${topic}:`, err.message);
        }
      }
    });
  }

  /**
   * Match an MQTT-style pattern against a concrete topic.
   */
  _matches(pattern, topic) {
    const pp = pattern.split('/');
    const tp = topic.split('/');
    if (pp.length !== tp.length) return false;
    return pp.every((seg, i) => seg === '+' || seg === tp[i]);
  }
}

// Export singleton
module.exports = new EventBus();
