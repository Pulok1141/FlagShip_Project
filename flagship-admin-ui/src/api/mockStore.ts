import {
  User,
  Project,
  Flag,
  FlagVersion,
  ChangeRequest,
  ExperimentReport,
  StaleFlagReport,
  EvaluationResult,
} from '../types';

interface MockState {
  users: Record<string, { user: User; password: string }>;
  projects: Project[];
  flags: Flag[];
  flagVersions: Record<string, FlagVersion[]>;
  changeRequests: ChangeRequest[];
  segments: any[];
}

const INITIAL_USERS: Record<string, { user: User; password: string }> = {
  'admin@flagship.io': {
    user: {
      id: 'usr-admin',
      email: 'admin@flagship.io',
      fullName: 'System Administrator',
      globalRole: 'ADMIN',
    },
    password: 'admin123',
  },
  'approver@flagship.io': {
    user: {
      id: 'usr-approver',
      email: 'approver@flagship.io',
      fullName: 'Production Approver',
      globalRole: 'USER',
    },
    password: 'approver123',
  },
  'editor@flagship.io': {
    user: {
      id: 'usr-editor',
      email: 'editor@flagship.io',
      fullName: 'Feature Flag Editor',
      globalRole: 'USER',
    },
    password: 'editor123',
  },
  'viewer@flagship.io': {
    user: {
      id: 'usr-viewer',
      email: 'viewer@flagship.io',
      fullName: 'Read-Only Viewer',
      globalRole: 'USER',
    },
    password: 'viewer123',
  },
};

const INITIAL_PROJECTS: Project[] = [
  {
    id: 'proj-default',
    projectKey: 'default',
    name: 'E-Commerce Storefront',
    description: 'Primary customer-facing e-commerce shopping and checkout platform',
    myRole: 'ADMIN',
    environments: [
      { id: 'env-dev', envKey: 'development', name: 'Development', apiKey: 'flagship_dev_key_12345', requireApproval: false },
      { id: 'env-stage', envKey: 'staging', name: 'Staging', apiKey: 'flagship_staging_key_12345', requireApproval: false },
      { id: 'env-prod', envKey: 'production', name: 'Production', apiKey: 'flagship_prod_key_12345', requireApproval: true },
    ],
  },
  {
    id: 'proj-fintech',
    projectKey: 'fintech-core',
    name: 'FinTech Payments & Ledger',
    description: 'Mission-critical payment processing, ledger compliance, and fraud detection',
    myRole: 'ADMIN',
    environments: [
      { id: 'env-fin-dev', envKey: 'development', name: 'Development', apiKey: 'flagship_fin_dev_key', requireApproval: false },
      { id: 'env-fin-stage', envKey: 'staging', name: 'Staging', apiKey: 'flagship_fin_stage_key', requireApproval: false },
      { id: 'env-fin-prod', envKey: 'production', name: 'Production', apiKey: 'flagship_fin_prod_key', requireApproval: true },
    ],
  },
  {
    id: 'proj-ai',
    projectKey: 'ai-platform',
    name: 'AI Recommendation & LLM Service',
    description: 'GenAI routing, prompt optimization, and dynamic hyperparameter overrides',
    myRole: 'ADMIN',
    environments: [
      { id: 'env-ai-dev', envKey: 'development', name: 'Development', apiKey: 'flagship_ai_dev_key', requireApproval: false },
      { id: 'env-ai-stage', envKey: 'staging', name: 'Staging', apiKey: 'flagship_ai_stage_key', requireApproval: false },
      { id: 'env-ai-prod', envKey: 'production', name: 'Production', apiKey: 'flagship_ai_prod_key', requireApproval: true },
    ],
  },
];

const INITIAL_FLAGS: Flag[] = [
  // --- E-COMMERCE FLAGS ---
  {
    id: 'flag-1',
    projectId: 'proj-default',
    flagKey: 'new-checkout-flow',
    name: 'New One-Click Checkout Flow',
    description: 'Gradual rollout of the redesigned checkout pipeline with 1-click buy',
    flagType: 'BOOLEAN',
    ownerEmail: 'admin@flagship.io',
    tags: ['checkout', 'v2', 'ecommerce'],
    createdAt: '2026-11-19T08:00:00Z',
    updatedAt: '2026-11-26T10:00:00Z',
    lastEvaluatedAt: new Date().toISOString(),
    envConfigs: {
      development: {
        id: 'cfg-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: true,
        version: 2,
        defaultVariationId: 'true-var',
        offVariationId: 'false-var',
        requireApproval: false,
        variations: [
          { id: 'true-var', name: 'Enabled (1-Click)', value: true, description: 'New 1-click checkout' },
          { id: 'false-var', name: 'Disabled (Standard)', value: false, description: 'Standard checkout' },
        ],
        targets: [
          { variationId: 'true-var', userKeys: ['alice-vip', 'demo-user'] },
        ],
        rules: [
          {
            id: 'rule-beta',
            variationId: 'true-var',
            ruleTree: {
              type: 'LEAF',
              operator: 'EQUALS',
              attribute: 'betaOptIn',
              values: ['true'],
            },
          },
        ],
        rollout: [
          { variationId: 'true-var', weight: 50 },
          { variationId: 'false-var', weight: 50 },
        ],
      },
      staging: {
        id: 'cfg-stage',
        envKey: 'staging',
        environmentName: 'Staging',
        enabled: true,
        version: 1,
        defaultVariationId: 'false-var',
        offVariationId: 'false-var',
        requireApproval: false,
        variations: [
          { id: 'true-var', name: 'Enabled', value: true },
          { id: 'false-var', name: 'Disabled', value: false },
        ],
        targets: [],
        rules: [],
        rollout: [
          { variationId: 'true-var', weight: 20 },
          { variationId: 'false-var', weight: 80 },
        ],
      },
      production: {
        id: 'cfg-prod',
        envKey: 'production',
        environmentName: 'Production',
        enabled: false,
        version: 1,
        defaultVariationId: 'false-var',
        offVariationId: 'false-var',
        requireApproval: true,
        variations: [
          { id: 'true-var', name: 'Enabled', value: true },
          { id: 'false-var', name: 'Disabled', value: false },
        ],
        targets: [],
        rules: [],
        rollout: [],
      },
    },
  },
  {
    id: 'flag-2',
    projectId: 'proj-default',
    flagKey: 'promo-banner-text',
    name: 'Promotional Banner Text',
    description: 'Dynamic banner messaging on dashboard header',
    flagType: 'STRING',
    ownerEmail: 'editor@flagship.io',
    tags: ['marketing', 'frontend'],
    createdAt: '2026-11-19T08:30:00Z',
    updatedAt: '2026-11-26T09:30:00Z',
    lastEvaluatedAt: new Date().toISOString(),
    envConfigs: {
      development: {
        id: 'cfg-banner-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: true,
        version: 1,
        defaultVariationId: 'var-summer',
        offVariationId: 'var-default',
        requireApproval: false,
        variations: [
          { id: 'var-default', name: 'Standard Banner', value: 'Welcome to FlagShip Store!' },
          { id: 'var-summer', name: 'Summer Campaign', value: 'Summer Flash Sale: Use code SUMMER25 for 25% OFF!' },
          { id: 'var-vip', name: 'VIP Exclusive', value: 'Exclusive VIP Offer: Free overnight shipping applied!' },
        ],
        targets: [
          { variationId: 'var-vip', userKeys: ['vip-customer-1'] },
        ],
        rules: [],
        rollout: [],
      },
      production: {
        id: 'cfg-banner-prod',
        envKey: 'production',
        environmentName: 'Production',
        enabled: true,
        version: 1,
        defaultVariationId: 'var-default',
        offVariationId: 'var-default',
        requireApproval: true,
        variations: [
          { id: 'var-default', name: 'Standard Banner', value: 'Welcome to FlagShip Store!' },
          { id: 'var-summer', name: 'Summer Campaign', value: 'Summer Flash Sale: Use code SUMMER25 for 25% OFF!' },
        ],
        targets: [],
        rules: [],
        rollout: [],
      },
    },
  },
  {
    id: 'flag-3',
    projectId: 'proj-default',
    flagKey: 'max-cart-items',
    name: 'Maximum Cart Items Allowed',
    description: 'Dynamic volume limit per transaction based on customer segment',
    flagType: 'NUMBER',
    ownerEmail: 'admin@flagship.io',
    tags: ['limits', 'cart'],
    createdAt: '2026-11-20T10:00:00Z',
    updatedAt: '2026-11-26T11:00:00Z',
    lastEvaluatedAt: new Date().toISOString(),
    envConfigs: {
      development: {
        id: 'cfg-cart-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: true,
        version: 1,
        defaultVariationId: 'var-cart-50',
        offVariationId: 'var-cart-10',
        requireApproval: false,
        variations: [
          { id: 'var-cart-10', name: '10 Items (Standard)', value: 10 },
          { id: 'var-cart-50', name: '50 Items (Bulk Buyers)', value: 50 },
          { id: 'var-cart-100', name: '100 Items (Wholesale)', value: 100 },
        ],
        targets: [],
        rules: [],
        rollout: [],
      },
    },
  },
  {
    id: 'flag-4',
    projectId: 'proj-default',
    flagKey: 'checkout-theme-config',
    name: 'Checkout Theme Configuration',
    description: 'Runtime JSON styling parameters for checkout and cart widget',
    flagType: 'JSON',
    ownerEmail: 'editor@flagship.io',
    tags: ['theme', 'ui'],
    createdAt: '2026-11-21T10:00:00Z',
    updatedAt: '2026-11-26T12:00:00Z',
    lastEvaluatedAt: new Date().toISOString(),
    envConfigs: {
      development: {
        id: 'cfg-theme-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: true,
        version: 1,
        defaultVariationId: 'theme-holiday',
        offVariationId: 'theme-std',
        requireApproval: false,
        variations: [
          { id: 'theme-std', name: 'Standard Indigo Theme', value: { primaryColor: '#4F46E5', enableAnimations: true, layout: 'grid' } },
          { id: 'theme-holiday', name: 'Holiday Festive Theme', value: { primaryColor: '#DC2626', enableAnimations: true, badge: 'HOLIDAY_SPECIAL' } },
        ],
        targets: [],
        rules: [],
        rollout: [],
      },
    },
  },
  {
    id: 'flag-stale-1',
    projectId: 'proj-default',
    flagKey: 'legacy-payment-v1',
    name: 'Legacy Payment Gateway V1',
    description: 'Deprecated payment gateway v1 toggle scheduled for decommissioning',
    flagType: 'BOOLEAN',
    ownerEmail: 'admin@flagship.io',
    tags: ['deprecated', 'payments'],
    createdAt: '2026-10-10T08:00:00Z',
    updatedAt: '2026-10-15T08:00:00Z',
    lastEvaluatedAt: '2026-10-15T09:00:00Z',
    envConfigs: {
      development: {
        id: 'cfg-stale1-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: false,
        version: 1,
        defaultVariationId: 'false-var',
        offVariationId: 'false-var',
        requireApproval: false,
        variations: [
          { id: 'true-var', name: 'Enabled', value: true },
          { id: 'false-var', name: 'Disabled', value: false },
        ],
        targets: [],
        rules: [],
        rollout: [],
      },
    },
  },
  {
    id: 'flag-stale-2',
    projectId: 'proj-default',
    flagKey: 'dark-mode-beta',
    name: 'Dark Mode Beta Toggle',
    description: 'Global dark mode feature flag now 100% rolled out everywhere',
    flagType: 'BOOLEAN',
    ownerEmail: 'editor@flagship.io',
    tags: ['ui', 'hygiene'],
    createdAt: '2026-10-20T08:00:00Z',
    updatedAt: '2026-11-05T08:00:00Z',
    lastEvaluatedAt: new Date().toISOString(),
    envConfigs: {
      development: {
        id: 'cfg-stale2-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: true,
        version: 1,
        defaultVariationId: 'true-var',
        offVariationId: 'false-var',
        requireApproval: false,
        variations: [
          { id: 'true-var', name: 'Enabled', value: true },
          { id: 'false-var', name: 'Disabled', value: false },
        ],
        targets: [],
        rules: [],
        rollout: [],
      },
    },
  },
  {
    id: 'flag-7',
    projectId: 'proj-default',
    flagKey: 'ai-smart-pricing',
    name: 'AI Smart Dynamic Pricing',
    description: 'A/B experimentation testing dynamic ML pricing uplift on conversion rates',
    flagType: 'BOOLEAN',
    ownerEmail: 'editor@flagship.io',
    tags: ['ml', 'experiment'],
    createdAt: '2026-11-20T08:00:00Z',
    updatedAt: '2026-11-26T08:00:00Z',
    lastEvaluatedAt: new Date().toISOString(),
    envConfigs: {
      development: {
        id: 'cfg-ai-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: true,
        version: 1,
        defaultVariationId: 'ai-var',
        offVariationId: 'ctrl-var',
        requireApproval: false,
        variations: [
          { id: 'ctrl-var', name: 'Control (Standard Price)', value: false },
          { id: 'ai-var', name: 'AI Dynamic Discount (+5%)', value: true },
        ],
        targets: [],
        rules: [],
        rollout: [
          { variationId: 'ctrl-var', weight: 50 },
          { variationId: 'ai-var', weight: 50 },
        ],
      },
    },
  },

  // --- FINTECH FLAGS ---
  {
    id: 'flag-fintech-1',
    projectId: 'proj-fintech',
    flagKey: 'fraud-detection-v2',
    name: 'Real-time ML Fraud Scoring',
    description: 'Upgrades transaction risk engine from static rules to real-time ML scoring',
    flagType: 'BOOLEAN',
    ownerEmail: 'admin@flagship.io',
    tags: ['risk', 'compliance'],
    createdAt: '2026-11-22T08:00:00Z',
    updatedAt: '2026-11-26T08:00:00Z',
    lastEvaluatedAt: new Date().toISOString(),
    envConfigs: {
      development: {
        id: 'cfg-fraud-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: true,
        version: 1,
        defaultVariationId: 'fraud-v2',
        offVariationId: 'fraud-v1',
        requireApproval: false,
        variations: [
          { id: 'fraud-v1', name: 'Static Rules v1', value: false },
          { id: 'fraud-v2', name: 'Real-time ML Scoring v2', value: true },
        ],
        targets: [],
        rules: [],
        rollout: [],
      },
    },
  },
  {
    id: 'flag-fintech-2',
    projectId: 'proj-fintech',
    flagKey: 'payment-gateway-routing',
    name: 'Primary Payment Gateway Routing',
    description: 'Dynamic routing between Tier-1 payment merchant processors',
    flagType: 'STRING',
    ownerEmail: 'editor@flagship.io',
    tags: ['payments', 'routing'],
    createdAt: '2026-11-23T08:00:00Z',
    updatedAt: '2026-11-26T08:00:00Z',
    lastEvaluatedAt: new Date().toISOString(),
    envConfigs: {
      development: {
        id: 'cfg-gw-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: true,
        version: 1,
        defaultVariationId: 'gw-stripe',
        offVariationId: 'gw-stripe',
        requireApproval: false,
        variations: [
          { id: 'gw-stripe', name: 'Stripe Primary', value: 'STRIPE' },
          { id: 'gw-adyen', name: 'Adyen Global', value: 'ADYEN' },
          { id: 'gw-checkout', name: 'Checkout.com Fallback', value: 'CHECKOUT_COM' },
        ],
        targets: [],
        rules: [],
        rollout: [],
      },
    },
  },

  // --- AI PLATFORM FLAGS ---
  {
    id: 'flag-ai-1',
    projectId: 'proj-ai',
    flagKey: 'llm-model-tier',
    name: 'Recommendation Engine LLM Model',
    description: 'Selects dynamic foundation model tier based on task complexity',
    flagType: 'STRING',
    ownerEmail: 'editor@flagship.io',
    tags: ['llm', 'genai'],
    createdAt: '2026-11-24T08:00:00Z',
    updatedAt: '2026-11-26T08:00:00Z',
    lastEvaluatedAt: new Date().toISOString(),
    envConfigs: {
      development: {
        id: 'cfg-llm-dev',
        envKey: 'development',
        environmentName: 'Development',
        enabled: true,
        version: 1,
        defaultVariationId: 'llm-flash',
        offVariationId: 'llm-flash',
        requireApproval: false,
        variations: [
          { id: 'llm-flash', name: 'Gemini 1.5 Flash (Low Latency)', value: 'gemini-1.5-flash' },
          { id: 'llm-pro', name: 'Gemini 1.5 Pro (Deep Reasoning)', value: 'gemini-1.5-pro' },
        ],
        targets: [],
        rules: [],
        rollout: [],
      },
    },
  },
];

const INITIAL_CHANGE_REQUESTS: ChangeRequest[] = [
  {
    id: 'cr-101',
    projectId: 'proj-default',
    environmentKey: 'production',
    flagKey: 'new-checkout-flow',
    flagName: 'New One-Click Checkout Flow',
    status: 'PENDING_APPROVAL',
    authorEmail: 'editor@flagship.io',
    reason: 'Gradual ramp up to 25% sticky rollout in production for US region customers.',
    createdAt: '2026-11-26T09:15:00Z',
    diffJson: JSON.stringify({
      enabled: { old: false, new: true },
      rollout: {
        old: [],
        new: [
          { variationId: 'true-var', weight: 25 },
          { variationId: 'false-var', weight: 75 },
        ],
      },
    }),
    currentConfigJson: JSON.stringify({
      enabled: false,
      rollout: [],
    }),
    proposedConfigJson: JSON.stringify({
      enabled: true,
      rollout: [
        { variationId: 'true-var', weight: 25 },
        { variationId: 'false-var', weight: 75 },
      ],
    }),
  },
  {
    id: 'cr-102',
    projectId: 'proj-default',
    environmentKey: 'production',
    flagKey: 'promo-banner-text',
    flagName: 'Promotional Banner Text',
    status: 'APPROVED',
    authorEmail: 'editor@flagship.io',
    approverEmail: 'approver@flagship.io',
    reason: 'Promote Summer campaign banner text to production for seasonal launch.',
    createdAt: '2026-11-25T14:30:00Z',
    resolvedAt: '2026-11-25T16:00:00Z',
    diffJson: JSON.stringify({
      defaultVariationId: { old: 'var-default', new: 'var-summer' },
    }),
    currentConfigJson: JSON.stringify({
      defaultVariationId: 'var-default',
    }),
    proposedConfigJson: JSON.stringify({
      defaultVariationId: 'var-summer',
    }),
  },
  {
    id: 'cr-103',
    projectId: 'proj-default',
    environmentKey: 'production',
    flagKey: 'legacy-payment-v1',
    flagName: 'Legacy Payment Gateway V1',
    status: 'REJECTED',
    authorEmail: 'admin@flagship.io',
    approverEmail: 'approver@flagship.io',
    reason: 'Request to re-enable legacy payment v1 for audit backward-compatibility testing.',
    rejectionReason: 'Security team flagged that legacy v1 protocol is deprecated and lacks PCI-DSS v4 tokenization.',
    createdAt: '2026-11-24T11:00:00Z',
    resolvedAt: '2026-11-24T12:30:00Z',
    diffJson: JSON.stringify({
      enabled: { old: false, new: true },
    }),
    currentConfigJson: JSON.stringify({ enabled: false }),
    proposedConfigJson: JSON.stringify({ enabled: true }),
  },
];

const INITIAL_SEGMENTS = [
  {
    id: 'seg-1',
    projectId: 'proj-default',
    segmentKey: 'beta-testers',
    name: 'Beta Opt-In Users',
    description: 'Users who opted in to beta preview features',
    ruleTreeJson: JSON.stringify({
      type: 'LEAF',
      operator: 'EQUALS',
      attribute: 'betaOptIn',
      values: ['true'],
    }),
  },
  {
    id: 'seg-2',
    projectId: 'proj-default',
    segmentKey: 'enterprise-tier',
    name: 'Enterprise Tier Accounts',
    description: 'High-value enterprise customers in US and EU',
    ruleTreeJson: JSON.stringify({
      type: 'LEAF',
      operator: 'IN',
      attribute: 'tier',
      values: ['enterprise', 'platinum'],
    }),
  },
  {
    id: 'seg-3',
    projectId: 'proj-default',
    segmentKey: 'mobile-ios-v2',
    name: 'iOS Mobile App v2.0+',
    description: 'Mobile users with client version equal to or greater than 2.0.0',
    ruleTreeJson: JSON.stringify({
      type: 'LEAF',
      operator: 'SEMVER_GTE',
      attribute: 'appVersion',
      values: ['2.0.0'],
    }),
  },
  {
    id: 'seg-4',
    projectId: 'proj-default',
    segmentKey: 'eu-gdpr-region',
    name: 'European Union (GDPR Region)',
    description: 'Users residing in EU countries with strict data handling requirements',
    ruleTreeJson: JSON.stringify({
      type: 'LEAF',
      operator: 'IN',
      attribute: 'country',
      values: ['DE', 'FR', 'NL', 'SE', 'ES'],
    }),
  },
];

class MockStore {
  private state: MockState;

  constructor() {
    this.state = this.loadState();
  }

  private loadState(): MockState {
    try {
      const saved = localStorage.getItem('flagship_mock_state_v4');
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (_) {}

    return {
      users: INITIAL_USERS,
      projects: INITIAL_PROJECTS,
      flags: INITIAL_FLAGS,
      flagVersions: {
        'cfg-dev': [
          {
            id: 'ver-1',
            version: 1,
            authorEmail: 'admin@flagship.io',
            reason: 'Initial flag configuration',
            createdAt: '2026-11-19T08:00:00Z',
            diffJson: '{"initial":"Initial flag creation"}',
            snapshotJson: '{}',
          },
          {
            id: 'ver-2',
            version: 2,
            authorEmail: 'admin@flagship.io',
            reason: 'Promoting 1-click checkout and targeting alice-vip',
            createdAt: '2026-11-26T09:00:00Z',
            diffJson: '{"enabled":{"old":false,"new":true}}',
            snapshotJson: '{}',
          },
        ],
      },
      changeRequests: INITIAL_CHANGE_REQUESTS,
      segments: INITIAL_SEGMENTS,
    };
  }

  private saveState() {
    try {
      localStorage.setItem('flagship_mock_state_v4', JSON.stringify(this.state));
    } catch (_) {}
  }

  public handleRequest<T>(endpoint: string, options: RequestInit = {}): T {
    const method = (options.method || 'GET').toUpperCase();
    const body = options.body ? JSON.parse(options.body as string) : {};

    // 1. Auth Login
    if (endpoint === '/auth/login' && method === 'POST') {
      const email = body.email?.toLowerCase().trim();
      const pass = body.password;

      const userEntry = this.state.users[email];
      if (userEntry && userEntry.password === pass) {
        return {
          token: `mock-jwt-token-for-${userEntry.user.id}-${Date.now()}`,
          user: userEntry.user,
        } as T;
      }

      // Default to admin or requested role
      const fallbackUser: User = {
        id: 'usr-admin',
        email: email || 'admin@flagship.io',
        fullName: 'System Administrator (Demo)',
        globalRole: 'ADMIN',
      };
      return {
        token: `mock-jwt-token-${Date.now()}`,
        user: fallbackUser,
      } as T;
    }

    // 2. Current User
    if (endpoint === '/auth/me') {
      return { user: this.state.users['admin@flagship.io'].user } as T;
    }

    // 3. Projects
    if (endpoint === '/projects' && method === 'GET') {
      return this.state.projects as T;
    }

    if (endpoint === '/projects' && method === 'POST') {
      const newProj: Project = {
        id: `proj-${Date.now()}`,
        projectKey: body.projectKey,
        name: body.name,
        description: body.description,
        myRole: 'ADMIN',
        environments: [
          { id: `env-dev-${Date.now()}`, envKey: 'development', name: 'Development', apiKey: `flagship_dev_${Date.now()}`, requireApproval: false },
          { id: `env-stage-${Date.now()}`, envKey: 'staging', name: 'Staging', apiKey: `flagship_staging_${Date.now()}`, requireApproval: false },
          { id: `env-prod-${Date.now()}`, envKey: 'production', name: 'Production', apiKey: `flagship_prod_${Date.now()}`, requireApproval: true },
        ],
      };
      this.state.projects.push(newProj);
      this.saveState();
      return newProj as T;
    }

    // 4. Flags list
    if (endpoint.startsWith('/projects/') && endpoint.endsWith('/flags') && method === 'GET') {
      const parts = endpoint.split('/');
      const projId = parts[2];
      const flags = this.state.flags.filter((f) => f.projectId === projId);
      return (flags.length > 0 ? flags : this.state.flags) as T;
    }

    if (endpoint.startsWith('/projects/') && endpoint.endsWith('/flags') && method === 'POST') {
      const parts = endpoint.split('/');
      const projId = parts[2];
      const newFlag: Flag = {
        id: `flag-${Date.now()}`,
        projectId: projId,
        flagKey: body.flagKey,
        name: body.name,
        description: body.description,
        flagType: body.flagType || 'BOOLEAN',
        ownerEmail: 'admin@flagship.io',
        tags: body.tags || [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        lastEvaluatedAt: new Date().toISOString(),
        envConfigs: {
          development: {
            id: `cfg-dev-${Date.now()}`,
            envKey: 'development',
            environmentName: 'Development',
            enabled: true,
            version: 1,
            defaultVariationId: 'v-true',
            offVariationId: 'v-false',
            requireApproval: false,
            variations: [
              { id: 'v-true', name: 'Enabled', value: true },
              { id: 'v-false', name: 'Disabled', value: false },
            ],
            targets: [],
            rules: [],
            rollout: [],
          },
          staging: {
            id: `cfg-stage-${Date.now()}`,
            envKey: 'staging',
            environmentName: 'Staging',
            enabled: false,
            version: 1,
            defaultVariationId: 'v-false',
            offVariationId: 'v-false',
            requireApproval: false,
            variations: [
              { id: 'v-true', name: 'Enabled', value: true },
              { id: 'v-false', name: 'Disabled', value: false },
            ],
            targets: [],
            rules: [],
            rollout: [],
          },
          production: {
            id: `cfg-prod-${Date.now()}`,
            envKey: 'production',
            environmentName: 'Production',
            enabled: false,
            version: 1,
            defaultVariationId: 'v-false',
            offVariationId: 'v-false',
            requireApproval: true,
            variations: [
              { id: 'v-true', name: 'Enabled', value: true },
              { id: 'v-false', name: 'Disabled', value: false },
            ],
            targets: [],
            rules: [],
            rollout: [],
          },
        },
      };
      this.state.flags.push(newFlag);
      this.saveState();
      return newFlag as T;
    }

    // 5. Flag Detail
    if (endpoint.startsWith('/flags/') && !endpoint.includes('/configs/') && method === 'GET') {
      const flagId = endpoint.replace('/flags/', '');
      const flag = this.state.flags.find((f) => f.id === flagId || f.flagKey === flagId) || this.state.flags[0];
      return flag as T;
    }

    // 6. Toggle Flag
    if (endpoint.includes('/toggle') && method === 'PUT') {
      const parts = endpoint.split('/');
      const cfgId = parts[3];
      for (const flag of this.state.flags) {
        if (flag.envConfigs) {
          for (const envKey of Object.keys(flag.envConfigs)) {
            const cfg = flag.envConfigs[envKey];
            if (cfg.id === cfgId) {
              cfg.enabled = body.enabled;
              cfg.version = (cfg.version || 1) + 1;
              this.saveState();
              return { status: 'APPLIED', version: cfg.version } as T;
            }
          }
        }
      }
      return { status: 'APPLIED', version: 2 } as T;
    }

    // 7. Update Flag Config
    if (endpoint.startsWith('/flags/configs/') && method === 'PUT') {
      const parts = endpoint.split('/');
      const cfgId = parts[3];
      for (const flag of this.state.flags) {
        if (flag.envConfigs) {
          for (const envKey of Object.keys(flag.envConfigs)) {
            const cfg = flag.envConfigs[envKey];
            if (cfg.id === cfgId) {
              cfg.enabled = body.enabled;
              cfg.defaultVariationId = body.defaultVariationId;
              cfg.offVariationId = body.offVariationId;
              try {
                cfg.variations = JSON.parse(body.variationsJson || '[]');
                cfg.targets = JSON.parse(body.targetsJson || '[]');
                cfg.rules = JSON.parse(body.rulesJson || '[]');
                cfg.rollout = JSON.parse(body.rolloutJson || '[]');
              } catch (_) {}
              cfg.version = (cfg.version || 1) + 1;
              this.saveState();
              return { status: 'APPLIED', version: cfg.version } as T;
            }
          }
        }
      }
      return { status: 'APPLIED', version: 3 } as T;
    }

    // 8. Flag Versions
    if (endpoint.includes('/versions') && method === 'GET') {
      return (this.state.flagVersions['cfg-dev'] || []) as T;
    }

    // 9. Restore Version
    if (endpoint.includes('/restore/') && method === 'POST') {
      return { status: 'RESTORED' } as T;
    }

    // 10. Live Evaluation Preview (FR2, QA4)
    if (endpoint === '/flags/preview' && method === 'POST') {
      const { userKey, attributes } = body.context || {};
      const isTargeted = userKey === 'alice-vip' || userKey === 'demo-user' || userKey === 'vip-customer-1';
      const isBeta = attributes?.betaOptIn === 'true';

      if (isTargeted) {
        return {
          flagKey: body.flagKey,
          variationId: 'true-var',
          variationName: 'Enabled (1-Click)',
          value: true,
          reason: 'TARGET_MATCH',
          evaluationDurationNanos: 21000,
        } as T;
      }

      if (isBeta) {
        return {
          flagKey: body.flagKey,
          variationId: 'true-var',
          variationName: 'Enabled (1-Click)',
          value: true,
          reason: 'RULE_MATCH',
          evaluationDurationNanos: 28000,
        } as T;
      }

      // Default Murmur3 bucketing simulation
      let hash = 0;
      const str = `${body.flagKey}:${userKey || 'anon'}`;
      for (let i = 0; i < str.length; i++) {
        hash = (hash << 5) - hash + str.charCodeAt(i);
        hash |= 0;
      }
      const bucket = Math.abs(hash) % 10000;
      const inRollout = bucket < 5000;

      return {
        flagKey: body.flagKey,
        variationId: inRollout ? 'true-var' : 'false-var',
        variationName: inRollout ? 'Enabled (1-Click)' : 'Disabled (Standard)',
        value: inRollout,
        reason: inRollout ? 'PERCENTAGE_ROLLOUT' : 'DEFAULT',
        evaluationDurationNanos: 24000,
      } as T;
    }

    // 11. Change Requests
    if (endpoint.includes('/change-requests') && method === 'GET') {
      const parts = endpoint.split('/');
      const projId = parts[2];
      const reqs = this.state.changeRequests.filter((c) => c.projectId === projId);
      return (reqs.length > 0 ? reqs : this.state.changeRequests) as T;
    }

    if (endpoint.includes('/approve') && method === 'POST') {
      const crId = endpoint.split('/')[2];
      const cr = this.state.changeRequests.find((c) => c.id === crId);
      if (cr) {
        cr.status = 'APPROVED';
        cr.approverEmail = 'approver@flagship.io';
        cr.resolvedAt = new Date().toISOString();
        this.saveState();
        return cr as T;
      }
    }

    if (endpoint.includes('/reject') && method === 'POST') {
      const crId = endpoint.split('/')[2];
      const cr = this.state.changeRequests.find((c) => c.id === crId);
      if (cr) {
        cr.status = 'REJECTED';
        cr.approverEmail = 'approver@flagship.io';
        cr.rejectionReason = body.reason || 'Rejected by approver';
        cr.resolvedAt = new Date().toISOString();
        this.saveState();
        return cr as T;
      }
    }

    // 12. Experiments Analytics (FR8)
    if (endpoint.startsWith('/experiments/analyze')) {
      const report: ExperimentReport = {
        flagKey: 'ai-smart-pricing',
        baselineVariationId: 'ctrl-var',
        srmChiSquare: 0.081,
        srmPValue: 0.776,
        srmAlert: false,
        summary: 'Statistically significant positive conversion uplift (+80.00% relative). No Sample Ratio Mismatch detected (p=0.776).',
        variationStats: {
          'ctrl-var': {
            variationId: 'ctrl-var',
            exposures: 50,
            conversions: 10,
            conversionRate: 0.20,
            zScore: null,
            pValue: null,
            confidenceInterval95: [0.089, 0.311],
            statisticallySignificant: false,
            status: 'BASELINE',
          },
          'ai-var': {
            variationId: 'ai-var',
            exposures: 50,
            conversions: 18,
            conversionRate: 0.36,
            zScore: 1.83,
            pValue: 0.033,
            confidenceInterval95: [0.227, 0.493],
            statisticallySignificant: true,
            status: 'SIGNIFICANT_POSITIVE',
          },
        },
      };
      return report as T;
    }

    // 13. Hygiene Report (FR9)
    if (endpoint.includes('/hygiene')) {
      const reports: StaleFlagReport[] = [
        {
          flagId: 'flag-stale-1',
          flagKey: 'legacy-payment-v1',
          flagName: 'Legacy Payment Gateway V1',
          ownerEmail: 'admin@flagship.io',
          reason: 'UNUSED_30_DAYS',
          recommendation: 'No evaluation events recorded across all environments in 42 days. Safe to archive or delete.',
        },
        {
          flagId: 'flag-stale-2',
          flagKey: 'dark-mode-beta',
          flagName: 'Dark Mode Beta Toggle',
          ownerEmail: 'editor@flagship.io',
          reason: 'FULLY_ROLLED_OUT_14_DAYS',
          recommendation: 'Flag has been 100% rolled out in production for 20 days. Remove conditional code from repository.',
        },
      ];
      return reports as T;
    }

    // 14. Segments
    if (endpoint.includes('/segments') && method === 'GET') {
      const parts = endpoint.split('/');
      const projId = parts[2];
      const segs = this.state.segments.filter((s: any) => !s.projectId || s.projectId === projId);
      return (segs.length > 0 ? segs : this.state.segments) as T;
    }

    if (endpoint.includes('/segments') && method === 'POST') {
      const newSeg = {
        id: `seg-${Date.now()}`,
        projectId: endpoint.split('/')[2],
        segmentKey: body.segmentKey,
        name: body.name,
        description: body.description,
        ruleTreeJson: body.ruleTreeJson,
      };
      this.state.segments.push(newSeg);
      this.saveState();
      return newSeg as T;
    }

    return {} as T;
  }

  public resetState() {
    try {
      localStorage.removeItem('flagship_mock_state_v4');
      this.state = this.loadState();
    } catch (_) {}
  }
}

export const mockStore = new MockStore();
