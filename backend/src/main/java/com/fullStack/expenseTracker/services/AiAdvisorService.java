package com.fullStack.expenseTracker.services;

import com.fullStack.expenseTracker.dto.reponses.ApiResponseDto;
import com.fullStack.expenseTracker.dto.requests.AiAdviceRequestDto;
import org.springframework.http.ResponseEntity;

public interface AiAdvisorService {
    ResponseEntity<ApiResponseDto<?>> analyzeFinances(AiAdviceRequestDto requestDto);
    ResponseEntity<ApiResponseDto<?>> askAdvisor(AiAdviceRequestDto requestDto);
}
