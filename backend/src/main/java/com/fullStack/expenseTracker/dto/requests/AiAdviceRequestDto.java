package com.fullStack.expenseTracker.dto.requests;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class AiAdviceRequestDto {
    private String email;
    private String riskProfile;
    private String question;
    private List<Map<String, String>> history;
    private List<Map<String, Object>> expenses;
    private List<Map<String, Object>> monthlyTrend;
}
