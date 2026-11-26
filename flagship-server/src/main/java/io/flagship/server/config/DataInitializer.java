package io.flagship.server.config;

import io.flagship.core.ast.LeafConditionNode;
import io.flagship.core.ast.OperatorType;
import io.flagship.core.model.*;
import io.flagship.server.domain.*;
import io.flagship.server.repository.*;
import io.flagship.server.service.FlagService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Component
public class DataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DataInitializer.class);

    private final UserRepository userRepository;
    private final ProjectRepository projectRepository;
    private final ProjectMembershipRepository projectMembershipRepository;
    private final EnvironmentRepository environmentRepository;
    private final FlagRepository flagRepository;
    private final FlagEnvConfigRepository flagEnvConfigRepository;
    private final SegmentRepository segmentRepository;
    private final ChangeRequestRepository changeRequestRepository;
    private final ExperimentEventRepository experimentEventRepository;
    private final PasswordEncoder passwordEncoder;
    private final FlagService flagService;

    public DataInitializer(
            UserRepository userRepository,
            ProjectRepository projectRepository,
            ProjectMembershipRepository projectMembershipRepository,
            EnvironmentRepository environmentRepository,
            FlagRepository flagRepository,
            FlagEnvConfigRepository flagEnvConfigRepository,
            SegmentRepository segmentRepository,
            ChangeRequestRepository changeRequestRepository,
            ExperimentEventRepository experimentEventRepository,
            PasswordEncoder passwordEncoder,
            FlagService flagService
    ) {
        this.userRepository = userRepository;
        this.projectRepository = projectRepository;
        this.projectMembershipRepository = projectMembershipRepository;
        this.environmentRepository = environmentRepository;
        this.flagRepository = flagRepository;
        this.flagEnvConfigRepository = flagEnvConfigRepository;
        this.segmentRepository = segmentRepository;
        this.changeRequestRepository = changeRequestRepository;
        this.experimentEventRepository = experimentEventRepository;
        this.passwordEncoder = passwordEncoder;
        this.flagService = flagService;
    }

    @Override
    public void run(ApplicationArguments args) {
        // 1. Ensure known demo users have verified BCrypt passwords
        updatePasswordIfPresent("admin@flagship.io", "admin123");
        updatePasswordIfPresent("editor@flagship.io", "editor123");
        updatePasswordIfPresent("approver@flagship.io", "approver123");
        updatePasswordIfPresent("viewer@flagship.io", "viewer123");

        // 2. Ensure default project and additional demo projects exist
        Project defaultProj = ensureProject("proj-default", "default", "E-Commerce Storefront",
                "Primary demonstration e-commerce web platform for FlagShip");
        Project fintechProj = ensureProject("proj-fintech", "fintech-core", "FinTech Payments & Ledger",
                "Mission-critical transaction processing, fraud routing, and ledger rules");
        Project aiProj = ensureProject("proj-ai", "ai-platform", "AI Recommendation & LLM Service",
                "Smart recommendation models, dynamic prompts, and inference hyperparameters");

        // 3. Seed flags, segments, experiments, and change requests on Default project
        if (flagRepository.findByProjectId(defaultProj.getId()).isEmpty()) {
            seedDefaultProjectData(defaultProj);
        }

        // 4. Seed flags on FinTech project if empty
        if (flagRepository.findByProjectId(fintechProj.getId()).isEmpty()) {
            seedFintechProjectData(fintechProj);
        }

        // 5. Seed flags on AI Platform project if empty
        if (flagRepository.findByProjectId(aiProj.getId()).isEmpty()) {
            seedAiProjectData(aiProj);
        }

        log.info("FlagShip demo data initialization completed successfully.");
    }

    private void updatePasswordIfPresent(String email, String rawPassword) {
        userRepository.findByEmail(email).ifPresent(user -> {
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            userRepository.save(user);
        });
    }

    private Project ensureProject(String id, String key, String name, String description) {
        return projectRepository.findByProjectKey(key).orElseGet(() -> {
            Project p = new Project(id, key, name, description);
            Project saved = projectRepository.save(p);

            // Create environments
            Environment dev = environmentRepository.save(new Environment(
                    "env-" + key + "-dev", saved, "development", "Development", "flagship_" + key + "_dev_key", false));
            Environment stage = environmentRepository.save(new Environment(
                    "env-" + key + "-stage", saved, "staging", "Staging", "flagship_" + key + "_stage_key", false));
            Environment prod = environmentRepository.save(new Environment(
                    "env-" + key + "-prod", saved, "production", "Production", "flagship_" + key + "_prod_key", true));

            // Create memberships for all default users
            userRepository.findByEmail("admin@flagship.io").ifPresent(u ->
                    projectMembershipRepository.save(new ProjectMembership("pm-" + key + "-adm", saved, u, ProjectRole.ADMIN)));
            userRepository.findByEmail("editor@flagship.io").ifPresent(u ->
                    projectMembershipRepository.save(new ProjectMembership("pm-" + key + "-edt", saved, u, ProjectRole.EDITOR)));
            userRepository.findByEmail("approver@flagship.io").ifPresent(u ->
                    projectMembershipRepository.save(new ProjectMembership("pm-" + key + "-app", saved, u, ProjectRole.APPROVER)));
            userRepository.findByEmail("viewer@flagship.io").ifPresent(u ->
                    projectMembershipRepository.save(new ProjectMembership("pm-" + key + "-viw", saved, u, ProjectRole.VIEWER)));

            return saved;
        });
    }

    private void seedDefaultProjectData(Project project) {
        List<Environment> envs = environmentRepository.findByProjectId(project.getId());
        Environment dev = envs.stream().filter(e -> "development".equals(e.getEnvKey())).findFirst().orElse(null);
        Environment stage = envs.stream().filter(e -> "staging".equals(e.getEnvKey())).findFirst().orElse(null);
        Environment prod = envs.stream().filter(e -> "production".equals(e.getEnvKey())).findFirst().orElse(null);

        // --- Flag 1: new-checkout-flow (BOOLEAN) ---
        Variation vTrue = new Variation("true-var", "Enabled (1-Click)", true);
        Variation vFalse = new Variation("false-var", "Disabled (Standard)", false);
        String checkoutVars = SnapshotJsonMapper.toJson(List.of(vTrue, vFalse));

        Flag flagCheckout = flagService.createFlag(
                project.getId(),
                new Flag("flag-1", project, "new-checkout-flow", "New One-Click Checkout Flow",
                        "Gradual rollout of redesigned checkout pipeline with 1-click buy", FlagType.BOOLEAN, "admin@flagship.io", "checkout,v2,ecommerce"),
                checkoutVars,
                "false-var"
        );

        // Configure Development (enabled, targeting alice-vip, betaOptIn rule, 50/50 rollout)
        if (dev != null) {
            flagEnvConfigRepository.findByFlagIdAndEnvironmentId(flagCheckout.getId(), dev.getId()).ifPresent(cfg -> {
                cfg.setEnabled(true);
                cfg.setDefaultVariationId("true-var");
                cfg.setTargetsJson(SnapshotJsonMapper.toJson(List.of(
                        new TargetRule("true-var", Set.of("alice-vip", "demo-user"))
                )));
                cfg.setRulesJson(SnapshotJsonMapper.toJson(List.of(
                        new SegmentRule("rule-beta", "Beta Opt-in",
                                new LeafConditionNode("betaOptIn", OperatorType.EQUALS, List.of("true")), "true-var")
                )));
                cfg.setRolloutJson(SnapshotJsonMapper.toJson(PercentageRollout.of(List.of(
                        new RolloutBucket("true-var", 5000),
                        new RolloutBucket("false-var", 5000)
                ))));
                flagEnvConfigRepository.save(cfg);
            });
        }

        // Configure Staging (20% rollout)
        if (stage != null) {
            flagEnvConfigRepository.findByFlagIdAndEnvironmentId(flagCheckout.getId(), stage.getId()).ifPresent(cfg -> {
                cfg.setEnabled(true);
                cfg.setRolloutJson(SnapshotJsonMapper.toJson(PercentageRollout.of(List.of(
                        new RolloutBucket("true-var", 2000),
                        new RolloutBucket("false-var", 8000)
                ))));
                flagEnvConfigRepository.save(cfg);
            });
        }

        // --- Flag 2: promo-banner-text (STRING) ---
        Variation vDefault = new Variation("var-default", "Standard Banner", "Welcome to FlagShip Store!");
        Variation vSummer = new Variation("var-summer", "Summer Campaign", "Summer Flash Sale: Use code SUMMER25 for 25% OFF!");
        Variation vVip = new Variation("var-vip", "VIP Exclusive", "Exclusive VIP Offer: Free overnight shipping applied!");
        String promoVars = SnapshotJsonMapper.toJson(List.of(vDefault, vSummer, vVip));

        Flag flagPromo = flagService.createFlag(
                project.getId(),
                new Flag("flag-2", project, "promo-banner-text", "Promotional Banner Text",
                        "Dynamic promotional banner messaging on dashboard header", FlagType.STRING, "editor@flagship.io", "marketing,frontend"),
                promoVars,
                "var-default"
        );
        if (dev != null) {
            flagEnvConfigRepository.findByFlagIdAndEnvironmentId(flagPromo.getId(), dev.getId()).ifPresent(cfg -> {
                cfg.setEnabled(true);
                cfg.setDefaultVariationId("var-summer");
                cfg.setTargetsJson(SnapshotJsonMapper.toJson(List.of(
                        new TargetRule("var-vip", Set.of("vip-customer-1"))
                )));
                flagEnvConfigRepository.save(cfg);
            });
        }

        // --- Flag 3: max-cart-items (NUMBER) ---
        Variation vCart10 = new Variation("cart-10", "10 Items (Standard)", 10);
        Variation vCart50 = new Variation("cart-50", "50 Items (Bulk Buyer)", 50);
        Variation vCart100 = new Variation("cart-100", "100 Items (Wholesale)", 100);
        String cartVars = SnapshotJsonMapper.toJson(List.of(vCart10, vCart50, vCart100));

        flagService.createFlag(
                project.getId(),
                new Flag("flag-3", project, "max-cart-items", "Maximum Cart Items Allowed",
                        "Dynamic cart volume limit according to customer tier", FlagType.NUMBER, "admin@flagship.io", "cart,limits"),
                cartVars,
                "cart-10"
        );

        // --- Flag 4: checkout-theme-config (JSON) ---
        Variation vThemeStd = new Variation("theme-std", "Standard Theme",
                Map.of("primaryColor", "#4F46E5", "enableAnimations", true, "layout", "grid"));
        Variation vThemeHoliday = new Variation("theme-holiday", "Holiday Festive Theme",
                Map.of("primaryColor", "#DC2626", "enableAnimations", true, "badge", "HOLIDAY_SPECIAL"));
        String themeVars = SnapshotJsonMapper.toJson(List.of(vThemeStd, vThemeHoliday));

        flagService.createFlag(
                project.getId(),
                new Flag("flag-4", project, "checkout-theme-config", "Checkout Theme Configuration",
                        "Runtime JSON styling parameters for checkout widget", FlagType.JSON, "editor@flagship.io", "theme,ui"),
                themeVars,
                "theme-std"
        );

        // --- Flag 5: legacy-payment-v1 (BOOLEAN) - Stale Flag (>30 Days Unused) ---
        Flag flagStale1 = new Flag("flag-stale-1", project, "legacy-payment-v1", "Legacy Payment Gateway V1",
                "Deprecated payment gateway v1 toggle scheduled for decommissioning", FlagType.BOOLEAN, "admin@flagship.io", "deprecated,payments");
        flagStale1.setCreatedAt(Instant.now().minus(45, ChronoUnit.DAYS));
        flagStale1.setLastEvaluatedAt(Instant.now().minus(42, ChronoUnit.DAYS));
        flagRepository.save(flagStale1);

        for (Environment env : envs) {
            flagEnvConfigRepository.save(new FlagEnvConfig("fec-stale1-" + env.getEnvKey(), flagStale1, env, false,
                    checkoutVars, "[]", "[]", "{}", "false-var", "false-var"));
        }

        // --- Flag 6: dark-mode-beta (BOOLEAN) - Stale Flag (>14 Days Fully Rolled Out) ---
        Flag flagStale2 = new Flag("flag-stale-2", project, "dark-mode-beta", "Dark Mode Beta Toggle",
                "Global dark mode feature flag now 100% rolled out everywhere", FlagType.BOOLEAN, "editor@flagship.io", "ui,hygiene");
        flagStale2.setFullyRolledOutSince(Instant.now().minus(20, ChronoUnit.DAYS));
        flagStale2.setLastEvaluatedAt(Instant.now().minus(2, ChronoUnit.HOURS));
        flagRepository.save(flagStale2);

        for (Environment env : envs) {
            flagEnvConfigRepository.save(new FlagEnvConfig("fec-stale2-" + env.getEnvKey(), flagStale2, env, true,
                    checkoutVars, "[]", "[]", "{}", "true-var", "false-var"));
        }

        // --- Flag 7: ai-smart-pricing (BOOLEAN) - A/B Test with Experiment Events ---
        Variation vControl = new Variation("ctrl-var", "Control (Standard Price)", false);
        Variation vAi = new Variation("ai-var", "AI Dynamic Discount (+5%)", true);
        String aiVars = SnapshotJsonMapper.toJson(List.of(vControl, vAi));

        flagService.createFlag(
                project.getId(),
                new Flag("flag-7", project, "ai-smart-pricing", "AI Smart Dynamic Pricing",
                        "A/B experimentation testing dynamic ML pricing uplift on conversion rates", FlagType.BOOLEAN, "editor@flagship.io", "ml,experiment"),
                aiVars,
                "ctrl-var"
        );

        // Seed 100+ Experiment Events for ai-smart-pricing
        seedExperimentEvents(project.getId(), "development", "ai-smart-pricing", "ctrl-var", "ai-var");

        // --- Segments ---
        segmentRepository.save(new Segment("seg-1", project, "beta-testers", "Beta Opt-In Users",
                "Users who explicitly opted into beta features",
                "{\"type\":\"LEAF\",\"operator\":\"EQUALS\",\"attribute\":\"betaOptIn\",\"values\":[\"true\"]}"));
        segmentRepository.save(new Segment("seg-2", project, "enterprise-tier", "Enterprise Tier Accounts",
                "High-value enterprise accounts in North America and Europe",
                "{\"type\":\"LEAF\",\"operator\":\"IN\",\"attribute\":\"tier\",\"values\":[\"enterprise\",\"platinum\"]}"));
        segmentRepository.save(new Segment("seg-3", project, "mobile-ios-v2", "iOS Mobile App v2.0+",
                "Mobile users on version 2.0.0 or higher",
                "{\"type\":\"LEAF\",\"operator\":\"SEMVER_GTE\",\"attribute\":\"appVersion\",\"values\":[\"2.0.0\"]}"));

        // --- Change Requests (4-Eyes Principle Demo) ---
        if (prod != null) {
            flagEnvConfigRepository.findByFlagIdAndEnvironmentId(flagCheckout.getId(), prod.getId()).ifPresent(prodCfg -> {
                // Pending Change Request (Demonstrates 4-Eyes Governance)
                ChangeRequest crPending = new ChangeRequest(
                        "cr-101",
                        project,
                        prod,
                        prodCfg,
                        "{\"enabled\":true,\"rollout\":[{\"variationId\":\"true-var\",\"weight\":25},{\"variationId\":\"false-var\",\"weight\":75}]}",
                        "{\"enabled\":false,\"rollout\":[]}",
                        "{\"enabled\":{\"old\":false,\"new\":true},\"rollout\":{\"old\":[],\"new\":[{\"variationId\":\"true-var\",\"weight\":25},{\"variationId\":\"false-var\",\"weight\":75}]}}",
                        "editor@flagship.io",
                        "Gradual ramp up to 25% sticky rollout in production for US region customers."
                );
                crPending.setStatus(ChangeRequest.Status.PENDING_APPROVAL);
                changeRequestRepository.save(crPending);
            });

            flagEnvConfigRepository.findByFlagIdAndEnvironmentId(flagPromo.getId(), prod.getId()).ifPresent(prodCfg -> {
                // Approved Change Request
                ChangeRequest crApproved = new ChangeRequest(
                        "cr-102",
                        project,
                        prod,
                        prodCfg,
                        "{\"enabled\":true,\"defaultVariationId\":\"var-summer\"}",
                        "{\"enabled\":true,\"defaultVariationId\":\"var-default\"}",
                        "{\"defaultVariationId\":{\"old\":\"var-default\",\"new\":\"var-summer\"}}",
                        "editor@flagship.io",
                        "Promote Summer campaign banner text to production for seasonal launch."
                );
                crApproved.setStatus(ChangeRequest.Status.APPROVED);
                crApproved.setApproverEmail("approver@flagship.io");
                crApproved.setResolvedAt(Instant.now().minus(1, ChronoUnit.DAYS));
                changeRequestRepository.save(crApproved);
            });
        }
    }

    private void seedFintechProjectData(Project project) {
        Variation vFraud1 = new Variation("fraud-v1", "Static Rules v1", false);
        Variation vFraud2 = new Variation("fraud-v2", "Real-time ML Scoring v2", true);
        flagService.createFlag(
                project.getId(),
                new Flag("flag-fintech-1", project, "fraud-detection-v2", "Real-time ML Fraud Scoring",
                        "Upgrades transaction risk engine from static rules to real-time ML scoring", FlagType.BOOLEAN, "admin@flagship.io", "risk,compliance"),
                SnapshotJsonMapper.toJson(List.of(vFraud1, vFraud2)),
                "fraud-v1"
        );

        Variation vStripe = new Variation("gw-stripe", "Stripe Primary", "STRIPE");
        Variation vAdyen = new Variation("gw-adyen", "Adyen Global", "ADYEN");
        Variation vCheckout = new Variation("gw-checkout", "Checkout.com Fallback", "CHECKOUT_COM");
        flagService.createFlag(
                project.getId(),
                new Flag("flag-fintech-2", project, "payment-gateway-routing", "Primary Payment Gateway Routing",
                        "Dynamic routing between Tier-1 payment merchant processors", FlagType.STRING, "editor@flagship.io", "payments,routing"),
                SnapshotJsonMapper.toJson(List.of(vStripe, vAdyen, vCheckout)),
                "gw-stripe"
        );
    }

    private void seedAiProjectData(Project project) {
        Variation vGeminiFlash = new Variation("llm-flash", "Gemini 1.5 Flash (Low Latency)", "gemini-1.5-flash");
        Variation vGeminiPro = new Variation("llm-pro", "Gemini 1.5 Pro (Deep Reasoning)", "gemini-1.5-pro");
        flagService.createFlag(
                project.getId(),
                new Flag("flag-ai-1", project, "llm-model-tier", "Recommendation Engine LLM Model",
                        "Selects dynamic foundation model tier based on task complexity", FlagType.STRING, "editor@flagship.io", "llm,genai"),
                SnapshotJsonMapper.toJson(List.of(vGeminiFlash, vGeminiPro)),
                "llm-flash"
        );

        Variation vTempLow = new Variation("temp-precise", "Deterministic (0.2)", 0.2);
        Variation vTempHigh = new Variation("temp-creative", "Creative (0.7)", 0.7);
        flagService.createFlag(
                project.getId(),
                new Flag("flag-ai-2", project, "temperature-override", "Model Temperature Hyperparameter",
                        "Dynamic sampling temperature for generation diversity", FlagType.NUMBER, "admin@flagship.io", "hyperparameters"),
                SnapshotJsonMapper.toJson(List.of(vTempLow, vTempHigh)),
                "temp-precise"
        );
    }

    private void seedExperimentEvents(String projectId, String envKey, String flagKey, String baselineId, String variantId) {
        List<ExperimentEvent> events = new ArrayList<>();
        Instant baseTime = Instant.now().minus(7, ChronoUnit.DAYS);

        // 50 users in baseline (10 conversions = 20% conversion rate)
        for (int i = 1; i <= 50; i++) {
            String userKey = "user-ctrl-" + i;
            events.add(new ExperimentEvent(null, projectId, envKey, flagKey, baselineId, userKey,
                    ExperimentEvent.EventType.EXPOSURE, "purchase", 1.0, baseTime.plus(i * 2, ChronoUnit.HOURS)));
            if (i <= 10) {
                events.add(new ExperimentEvent(null, projectId, envKey, flagKey, baselineId, userKey,
                        ExperimentEvent.EventType.GOAL, "purchase", 1.0, baseTime.plus(i * 2 + 1, ChronoUnit.HOURS)));
            }
        }

        // 50 users in variant (18 conversions = 36% conversion rate, +80% relative uplift)
        for (int i = 1; i <= 50; i++) {
            String userKey = "user-var-" + i;
            events.add(new ExperimentEvent(null, projectId, envKey, flagKey, variantId, userKey,
                    ExperimentEvent.EventType.EXPOSURE, "purchase", 1.0, baseTime.plus(i * 2, ChronoUnit.HOURS)));
            if (i <= 18) {
                events.add(new ExperimentEvent(null, projectId, envKey, flagKey, variantId, userKey,
                        ExperimentEvent.EventType.GOAL, "purchase", 1.0, baseTime.plus(i * 2 + 1, ChronoUnit.HOURS)));
            }
        }

        experimentEventRepository.saveAll(events);
    }
}
