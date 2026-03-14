/**
 * config.js - Global branding and configuration for the BasilSQL Framework
 */

const BASILSQL_FRAMEWORK_CONFIG = {
  appName: 'BasilSQL',
  appLogoMark: 'B',
  appLogoTitle: 'BasilSQL',
  defaultTheme: 'dark',
  primaryColor: '#4a90e2',
  
  // Dashboard Settings
  showMockDataInDebug: true,
  
  // Default AI Model Display
  defaultAiModel: 'gpt-4o',
  
  // Navigation
  returnToAppUrl: '#',
  
  // KPI Definitions (moved from reports.json for simplicity in this step, or keep separately)
  // We will externalize these to reports.json in Phase 4.3
};

// Export to window for global access
window.BASILSQL_CONFIG = BASILSQL_FRAMEWORK_CONFIG;
