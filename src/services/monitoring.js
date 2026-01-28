class PerformanceMonitor {
  constructor() {
    this.metrics = {};
    this.reportEndpoint = process.env.REACT_APP_MONITORING_ENDPOINT;
    this.isEnabled = process.env.NODE_ENV === 'production';
    this.init();
  }

  init() {
    if (typeof window !== 'undefined' && this.isEnabled) {
      this.setupPerformanceObserver();
      this.setupErrorTracking();
      this.setupResourceTiming();
      this.setupNetworkMonitoring();
      this.setupMemoryMonitoring();
    }
  }

  setupPerformanceObserver() {
    if ('PerformanceObserver' in window) {
      // Long Tasks monitoring
      const longTaskObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (entry.duration > 50) { // Tasks longer than 50ms
            this.trackMetric('long_task', {
              duration: entry.duration,
              startTime: entry.startTime,
              name: entry.name
            });
            this.reportToAnalytics('long_task', entry.duration);
          }
        });
      });
      longTaskObserver.observe({ entryTypes: ['longtask'] });

      // Layout Shift monitoring (CLS)
      let clsValue = 0;
      let clsEntries = [];

      const clsObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          if (!entry.hadRecentInput) {
            clsEntries.push(entry);
            clsValue += entry.value;
          }
        });
        this.trackMetric('cls', clsValue);
      });
      clsObserver.observe({ entryTypes: ['layout-shift'] });

      // Largest Contentful Paint (LCP)
      const lcpObserver = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const lastEntry = entries[entries.length - 1];
        this.trackMetric('lcp', lastEntry.startTime);
        this.reportToAnalytics('lcp', lastEntry.startTime);
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

      // First Input Delay (FID)
      const fidObserver = new PerformanceObserver((list) => {
        list.getEntries().forEach((entry) => {
          const delay = entry.processingStart - entry.startTime;
          this.trackMetric('fid', delay);
          this.reportToAnalytics('fid', delay);
        });
      });
      fidObserver.observe({ entryTypes: ['first-input'] });
    }
  }

  setupErrorTracking() {
    // Global error handler
    window.addEventListener('error', (event) => {
      this.trackError({
        type: 'unhandled_error',
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error?.stack,
        timestamp: new Date().toISOString()
      });
    });

    // Unhandled promise rejections
    window.addEventListener('unhandledrejection', (event) => {
      this.trackError({
        type: 'unhandled_rejection',
        reason: event.reason?.toString(),
        timestamp: new Date().toISOString()
      });
    });
  }

  setupResourceTiming() {
    if ('performance' in window) {
      const resources = performance.getEntriesByType('resource');
      resources.forEach((resource) => {
        if (resource.initiatorType === 'script' || resource.initiatorType === 'css') {
          this.trackMetric('resource_load', {
            name: resource.name,
            duration: resource.duration,
            size: resource.transferSize,
            type: resource.initiatorType
          });
        }
      });
    }
  }

  setupNetworkMonitoring() {
    if ('connection' in navigator) {
      const connection = navigator.connection;
      this.trackMetric('network_info', {
        effectiveType: connection.effectiveType,
        rtt: connection.rtt,
        downlink: connection.downlink,
        saveData: connection.saveData
      });

      connection.addEventListener('change', () => {
        this.trackMetric('network_change', {
          effectiveType: connection.effectiveType,
          rtt: connection.rtt,
          downlink: connection.downlink
        });
      });
    }
  }

  setupMemoryMonitoring() {
    if ('memory' in performance) {
      setInterval(() => {
        const memory = performance.memory;
        this.trackMetric('memory_usage', {
          usedJSHeapSize: memory.usedJSHeapSize,
          totalJSHeapSize: memory.totalJSHeapSize,
          jsHeapSizeLimit: memory.jsHeapSizeLimit
        });
      }, 60000); // Every minute
    }
  }

  trackMetric(name, value) {
    if (!this.isEnabled) return;

    this.metrics[name] = this.metrics[name] || [];
    this.metrics[name].push({
      value,
      timestamp: Date.now()
    });

    // Keep only last 100 entries
    if (this.metrics[name].length > 100) {
      this.metrics[name].shift();
    }
  }

  trackError(errorData) {
    if (!this.isEnabled) return;

    console.error('Tracked error:', errorData);

    // Send to error reporting service
    if (this.reportEndpoint) {
      navigator.sendBeacon(`${this.reportEndpoint}/errors`, JSON.stringify({
        ...errorData,
        url: window.location.href,
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language
      }));
    }

    // Send to Sentry if configured
    if (window.Sentry) {
      window.Sentry.captureException(new Error(errorData.message), {
        extra: errorData
      });
    }
  }

  reportToAnalytics(metric, value) {
    if (!this.isEnabled || !this.reportEndpoint) return;

    const data = {
      metric,
      value,
      timestamp: Date.now(),
      sessionId: this.getSessionId(),
      page: window.location.pathname
    };

    // Use sendBeacon for reliable delivery
    navigator.sendBeacon(`${this.reportEndpoint}/metrics`, JSON.stringify(data));
  }

  getSessionId() {
    let sessionId = sessionStorage.getItem('performance_session_id');
    if (!sessionId) {
      sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      sessionStorage.setItem('performance_session_id', sessionId);
    }
    return sessionId;
  }

  getUserTiming(name) {
    const marks = performance.getEntriesByName(name, 'mark');
    const measures = performance.getEntriesByName(name, 'measure');
    return { marks, measures };
  }

  clearMetrics() {
    this.metrics = {};
  }

  getMetrics() {
    return this.metrics;
  }

  // API to manually track custom metrics
  static trackCustomMetric(name, value, metadata = {}) {
    if (window.performanceMonitor) {
      window.performanceMonitor.trackMetric(name, {
        value,
        ...metadata,
        timestamp: Date.now()
      });
    }
  }

  static trackApiCall(endpoint, duration, status, method = 'GET') {
    if (window.performanceMonitor) {
      window.performanceMonitor.trackMetric('api_call', {
        endpoint,
        duration,
        status,
        method,
        timestamp: Date.now()
      });
    }
  }

  static trackUserAction(action, metadata = {}) {
    if (window.performanceMonitor) {
      window.performanceMonitor.trackMetric('user_action', {
        action,
        ...metadata,
        timestamp: Date.now()
      });
    }
  }
}

// Export singleton instance
const performanceMonitor = new PerformanceMonitor();
export default performanceMonitor;