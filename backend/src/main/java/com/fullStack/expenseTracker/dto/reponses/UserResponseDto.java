package com.fullStack.expenseTracker.dto.reponses;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.Date;

@AllArgsConstructor
@Data
public class UserResponseDto {

    private Long id;

    private String username;

    private String email;

    private boolean enabled;

    private Double expense;

    private Double income;

    private Integer noOfTransactions;

    private String role;

    private Date createdAt;

    private Date deactivatedAt;

}
