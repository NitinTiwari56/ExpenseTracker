package com.fullStack.expenseTracker.services.impls;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fullStack.expenseTracker.dto.reponses.ApiResponseDto;
import com.fullStack.expenseTracker.dto.requests.AiAdviceRequestDto;
import com.fullStack.expenseTracker.enums.ApiResponseStatus;
import com.fullStack.expenseTracker.models.Transaction;
import com.fullStack.expenseTracker.repository.TransactionRepository;
import com.fullStack.expenseTracker.services.AiAdvisorService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

@Service
@Slf4j
public class AiAdvisorServiceImpl implements AiAdvisorService {

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @Value("${app.groq.api.key:}")
    private String groqApiKey;

    @Value("${app.groq.model:openai/gpt-oss-120b}")
    private String groqModel;

    @Value("${app.groq.api.url:https://api.groq.com/openai/v1/chat/completions}")
    private String groqApiUrl;

    private static final List<String> FALLBACK_MODELS = List.of(
            "openai/gpt-oss-120b",
            "qwen/qwen3.8-27b",
            "openai/gpt-oss-20b"
    );

    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .build();

    private String resolveApiKey() {
        String key = groqApiKey != null ? groqApiKey.trim() : "";
        if (key.isEmpty() || "YOUR_GROQ_API_KEY_HERE".equals(key)) {
            String envKey = System.getenv("GROQ_API_KEY");
            if (envKey != null && !envKey.trim().isEmpty()) {
                return envKey.trim();
            }
            return "";
        }
        return key;
    }

    private String buildLedgerContext(AiAdviceRequestDto req) {
        String email = req.getEmail() != null ? req.getEmail().trim() : "";
        String riskProfile = (req.getRiskProfile() != null && !req.getRiskProfile().isBlank())
                ? req.getRiskProfile().trim()
                : "Balanced";

        Map<String, Double> byCategory = new LinkedHashMap<>();
        Map<String, Double> byItem = new LinkedHashMap<>();
        Map<String, Integer> itemCounts = new LinkedHashMap<>();
        double totalExpense = 0.0;
        double totalIncome = 0.0;

        if (!email.isEmpty()) {
            try {
                Page<Transaction> txPage = transactionRepository.findByUser(
                        email,
                        PageRequest.of(0, 300, Sort.by(Sort.Direction.DESC, "date")),
                        "",
                        ""
                );
                for (Transaction t : txPage.getContent()) {
                    double amt = t.getAmount();
                    int typeId = t.getCategory().getTransactionType().getTransactionTypeId();
                    if (typeId == 1) {
                        totalExpense += amt;
                        String cat = t.getCategory().getCategoryName();
                        byCategory.merge(cat, amt, Double::sum);

                        String item = (t.getDescription() != null && !t.getDescription().isBlank())
                                ? t.getDescription().trim()
                                : cat;
                        byItem.merge(item, amt, Double::sum);
                        itemCounts.merge(item, 1, Integer::sum);
                    } else if (typeId == 2) {
                        totalIncome += amt;
                    }
                }
            } catch (Exception e) {
                log.warn("Fallback to request payload expenses: {}", e.getMessage());
            }
        }

        // Fallback to frontend-supplied expenses if DB lookup was empty
        if (totalExpense == 0.0 && req.getExpenses() != null) {
            for (Map<String, Object> exp : req.getExpenses()) {
                double amt = exp.get("amount") instanceof Number
                        ? ((Number) exp.get("amount")).doubleValue()
                        : 0.0;
                if (amt <= 0) continue;
                totalExpense += amt;
                String cat = Objects.toString(exp.get("categoryName"), "General");
                byCategory.merge(cat, amt, Double::sum);
                String desc = Objects.toString(exp.get("description"), "").trim();
                String item = desc.isEmpty() ? cat : desc;
                byItem.merge(item, amt, Double::sum);
                itemCounts.merge(item, 1, Integer::sum);
            }
        }

        List<Map<String, Object>> sortedCats = new ArrayList<>();
        final double finalTotalExp = totalExpense;
        byCategory.entrySet().stream()
                .sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
                .limit(10)
                .forEach(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("category", e.getKey());
                    m.put("amount_rs", Math.round(e.getValue()));
                    m.put("share_pct", finalTotalExp > 0
                            ? Math.round((e.getValue() / finalTotalExp) * 1000.0) / 10.0
                            : 0.0);
                    sortedCats.add(m);
                });

        List<Map<String, Object>> sortedItems = new ArrayList<>();
        byItem.entrySet().stream()
                .sorted((a, b) -> Double.compare(b.getValue(), a.getValue()))
                .limit(15)
                .forEach(e -> {
                    Map<String, Object> m = new LinkedHashMap<>();
                    m.put("item", e.getKey());
                    m.put("amount_rs", Math.round(e.getValue()));
                    m.put("entries", itemCounts.getOrDefault(e.getKey(), 1));
                    m.put("share_pct", finalTotalExp > 0
                            ? Math.round((e.getValue() / finalTotalExp) * 1000.0) / 10.0
                            : 0.0);
                    sortedItems.add(m);
                });

        try {
            return String.format(
                    "Risk Appetite: %s\nTotal Recorded Income: Rs. %.0f\nTotal Recorded Expenses: Rs. %.0f\nNet Surplus: Rs. %.0f\nSpending by Category: %s\nSpending by Specific Item: %s\nMonthly Trend Summary: %s",
                    riskProfile,
                    totalIncome,
                    totalExpense,
                    Math.max(0, totalIncome - totalExpense),
                    objectMapper.writeValueAsString(sortedCats),
                    objectMapper.writeValueAsString(sortedItems),
                    objectMapper.writeValueAsString(req.getMonthlyTrend() != null ? req.getMonthlyTrend() : Collections.emptyList())
            );
        } catch (Exception e) {
            return "Risk Appetite: " + riskProfile + ", Total Expenses: Rs. " + Math.round(totalExpense);
        }
    }

    private record GroqResult(String content, String modelUsed) {}

    private String extractJsonObject(String raw) {
        if (raw == null) return "{}";
        String trimmed = raw.trim();
        int start = trimmed.indexOf('{');
        int end = trimmed.lastIndexOf('}');
        if (start >= 0 && end > start) {
            return trimmed.substring(start, end + 1);
        }
        return trimmed;
    }

    private GroqResult callGroqWithFallbacks(List<Map<String, String>> messages, boolean jsonMode) throws Exception {
        LinkedHashSet<String> candidates = new LinkedHashSet<>();
        if (groqModel != null && !groqModel.isBlank()) {
            candidates.add(groqModel.trim());
        }
        candidates.addAll(FALLBACK_MODELS);

        Exception lastError = null;
        for (String candidate : candidates) {
            try {
                String out = callGroqSingle(messages, jsonMode, candidate);
                return new GroqResult(out, candidate);
            } catch (Exception ex) {
                lastError = ex;
                log.warn("Groq model {} failed ({}), trying next fallback...", candidate, ex.getMessage());
                // If strict json_object mode was rejected (HTTP 400), retry same model once without json_object
                if (jsonMode && ex.getMessage() != null && ex.getMessage().contains("HTTP 400")) {
                    try {
                        String out = callGroqSingle(messages, false, candidate);
                        return new GroqResult(out, candidate);
                    } catch (Exception ignored) {}
                }
            }
        }
        throw lastError != null ? lastError : new RuntimeException("All Groq models failed");
    }

    private String callGroqSingle(List<Map<String, String>> messages, boolean jsonMode, String modelName) throws Exception {
        String key = resolveApiKey();
        if (key.isEmpty()) {
            throw new IllegalStateException("GROQ_KEY_NOT_CONFIGURED");
        }

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("model", modelName);
        payload.put("messages", messages);
        payload.put("temperature", 0.45);
        payload.put("max_tokens", 4096);
        if (jsonMode) {
            payload.put("response_format", Map.of("type", "json_object"));
        }

        String requestBody = objectMapper.writeValueAsString(payload);

        HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(groqApiUrl))
                .timeout(Duration.ofSeconds(40))
                .header("Authorization", "Bearer " + key)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(requestBody))
                .build();

        HttpResponse<String> response = httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());

        if (response.statusCode() < 200 || response.statusCode() >= 300) {
            log.error("Groq API error {} on model {}: {}", response.statusCode(), modelName, response.body());
            throw new RuntimeException("Groq API returned HTTP " + response.statusCode());
        }

        JsonNode root = objectMapper.readTree(response.body());
        return root.path("choices").path(0).path("message").path("content").asText();
    }

    @Override
    public ResponseEntity<ApiResponseDto<?>> analyzeFinances(AiAdviceRequestDto requestDto) {
        String key = resolveApiKey();
        if (key.isEmpty()) {
            log.warn("Groq API key is missing. Set app.groq.api.key in application.properties.");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                    new ApiResponseDto<>(
                            ApiResponseStatus.FAILED,
                            HttpStatus.SERVICE_UNAVAILABLE,
                            "Something went wrong. Please try again later."
                    )
            );
        }

        try {
            String ledgerContext = buildLedgerContext(requestDto);

            String systemPrompt = "You are MyWallet AI, an expert personal finance & Indian market wealth strategist. "
                    + "Analyze the user's real Indian Rupee (Rs.) expense transactions to recommend concrete ways to reduce spending "
                    + "(every item in expense_cuts must have a realistic positive potential_saving > 0), "
                    + "and suggest realistic Indian investments tailored to their surplus and risk profile across three exact categories: "
                    + "\"IPO\" (ONLY recent 2024-2026 Indian SEBI Mainboard IPO listings like Bajaj Housing Finance, NTPC Green Energy, Waaree Energies, Hyundai Motor India, Swiggy, Vishal Mega Mart, or an ASBA Liquid-ETF Retail IPO Lot Reserve—NEVER place long-listed Sensex companies like Reliance or Tata Motors under IPO, and NEVER invent fictional names), "
                    + "\"Stock / ETF\" (established NSE/BSE stocks & ETFs like NIFTYBEES, JUNIORBEES, HDFCBANK, TCS, RELIANCE, LT, ICICIBANK, SBIN, ITC), and "
                    + "\"Policy & Scheme\" (real Government schemes & IRDAI insurance policies like PPF, NPS Tier-1, Sovereign Gold / GOLDBEES, Pure Term Life Plan, Sec 80D Comprehensive Health Floater). "
                    + "Never use emojis, emoticons, or decorative symbols anywhere in your text. Write in a calm, editorial, human private-banking tone. "
                    + "Respond ONLY with a valid JSON object matching this exact schema:\n"
                    + "{\n"
                    + "  \"executive_summary\": \"2 concise personalized sentences referencing their actual top Rs. expenses and savings capacity\",\n"
                    + "  \"estimated_monthly_savings\": 1800,\n"
                    + "  \"recommended_monthly_investment\": 3500,\n"
                    + "  \"expense_cuts\": [\n"
                    + "    {\n"
                    + "      \"target\": \"Category or Item Name\",\n"
                    + "      \"current_spend\": 5000,\n"
                    + "      \"potential_saving\": 1100,\n"
                    + "      \"priority\": \"High Impact\" | \"Quick Win\" | \"Optimize\",\n"
                    + "      \"tip\": \"Specific actionable step to reduce this exact expense\"\n"
                    + "    }\n"
                    + "  ],\n"
                    + "  \"investments\": [\n"
                    + "    {\n"
                    + "      \"category\": \"IPO\" | \"Stock / ETF\" | \"Policy & Scheme\",\n"
                    + "      \"title\": \"Investment Name\",\n"
                    + "      \"ticker_or_provider\": \"NSE ticker / Issuer / Govt Scheme\",\n"
                    + "      \"suggested_allocation\": \"Rs. 1,500 / mo\",\n"
                    + "      \"risk_level\": \"Low\" | \"Moderate\" | \"High\",\n"
                    + "      \"horizon\": \"3-5+ Years\",\n"
                    + "      \"rationale\": \"Why this fits the user's ledger and risk profile\"\n"
                    + "    }\n"
                    + "  ]\n"
                    + "}";

            String userPrompt = "Analyze this user's MyWallet ledger and return 3-4 personalized expense_cuts and 6 investments (2 IPO, 2 Stock / ETF, 2 Policy & Scheme):\n\n"
                    + ledgerContext;

            List<Map<String, String>> messages = List.of(
                    Map.of("role", "system", "content", systemPrompt),
                    Map.of("role", "user", "content", userPrompt)
            );

            GroqResult result = callGroqWithFallbacks(messages, true);
            String cleanJson = extractJsonObject(result.content());
            Map<String, Object> parsed = objectMapper.readValue(cleanJson, new TypeReference<>() {});
            parsed.put("mode", "groq-live");
            parsed.put("model", result.modelUsed());

            return ResponseEntity.ok(
                    new ApiResponseDto<>(
                            ApiResponseStatus.SUCCESS,
                            HttpStatus.OK,
                            parsed
                    )
            );
        } catch (Exception e) {
            log.error("Failed to generate Groq financial analysis: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(
                    new ApiResponseDto<>(
                            ApiResponseStatus.FAILED,
                            HttpStatus.INTERNAL_SERVER_ERROR,
                            "Something went wrong. Please try again later."
                    )
            );
        }
    }

    @Override
    public ResponseEntity<ApiResponseDto<?>> askAdvisor(AiAdviceRequestDto requestDto) {
        String key = resolveApiKey();
        if (key.isEmpty()) {
            log.warn("Groq API key is missing. Set app.groq.api.key in application.properties.");
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE).body(
                    new ApiResponseDto<>(
                            ApiResponseStatus.FAILED,
                            HttpStatus.SERVICE_UNAVAILABLE,
                            "Something went wrong. Please try again later."
                    )
            );
        }

        try {
            String ledgerContext = buildLedgerContext(requestDto);
            String systemPrompt = "You are MyWallet AI, a sharp, practical personal finance & Indian market advisor. "
                    + "Use the user's actual MyWallet expense data below to personalize every answer. "
                    + "Format your response cleanly using short ### section headings and concise single-level bullet points (- **Topic:** clear advice). "
                    + "Never put two hyphens/bullets on the same line, and keep each bullet 1-2 sentences max so it is effortless to scan. "
                    + "Never use emojis, emoticons, or decorative symbols anywhere in your response—write in a clean, human private-banking advisory tone. "
                    + "Cover expense reductions, Indian IPO screening (GMP, QIB subscription, P/E, ASBA), NSE/BSE Stocks & ETFs, or Policies (PPF, NPS, Term Life, Health Insurance) as asked.\n\n"
                    + "User Ledger Snapshot:\n" + ledgerContext;

            List<Map<String, String>> messages = new ArrayList<>();
            messages.add(Map.of("role", "system", "content", systemPrompt));

            if (requestDto.getHistory() != null) {
                for (Map<String, String> turn : requestDto.getHistory()) {
                    String role = "user".equalsIgnoreCase(turn.get("role")) ? "user" : "assistant";
                    String text = turn.getOrDefault("text", turn.getOrDefault("content", ""));
                    if (!text.isBlank()) {
                        messages.add(Map.of("role", role, "content", text));
                    }
                }
            }

            messages.add(Map.of("role", "user", "content",
                    requestDto.getQuestion() != null ? requestDto.getQuestion() : "How can I save and invest better?"));

            GroqResult result = callGroqWithFallbacks(messages, false);

            return ResponseEntity.ok(
                    new ApiResponseDto<>(
                            ApiResponseStatus.SUCCESS,
                            HttpStatus.OK,
                            Map.of("answer", result.content(), "model", result.modelUsed())
                    )
            );
        } catch (Exception e) {
            log.error("Failed to answer Groq follow-up question: {}", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(
                    new ApiResponseDto<>(
                            ApiResponseStatus.FAILED,
                            HttpStatus.INTERNAL_SERVER_ERROR,
                            "Something went wrong. Please try again later."
                    )
            );
        }
    }
}
