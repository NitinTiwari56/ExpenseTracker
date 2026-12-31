package com.fullStack.expenseTracker.controllers;

import com.fullStack.expenseTracker.dto.reponses.ApiResponseDto;
import com.fullStack.expenseTracker.dto.requests.AiAdviceRequestDto;
import com.fullStack.expenseTracker.services.AiAdvisorService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/mywallet/ai")
public class AiAdvisorController {

    @Autowired
    private AiAdvisorService aiAdvisorService;

    @PostMapping("/analyze")
    @PreAuthorize("hasRole('ROLE_USER') or hasRole('ROLE_ADMIN')")
    public ResponseEntity<ApiResponseDto<?>> analyzeFinances(@RequestBody AiAdviceRequestDto requestDto) {
        return aiAdvisorService.analyzeFinances(requestDto);
    }

    @PostMapping("/ask")
    @PreAuthorize("hasRole('ROLE_USER') or hasRole('ROLE_ADMIN')")
    public ResponseEntity<ApiResponseDto<?>> askAdvisor(@RequestBody AiAdviceRequestDto requestDto) {
        return aiAdvisorService.askAdvisor(requestDto);
    }
}
