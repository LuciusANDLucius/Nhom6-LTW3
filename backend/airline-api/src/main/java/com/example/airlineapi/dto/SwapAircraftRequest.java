package com.example.airlineapi.dto;

// Body của PATCH /v1/admin/flights/{flightNumber}/swap-aircraft?date=YYYY-MM-DD
public class SwapAircraftRequest {
    private String newAircraftCode;
    private String reason;

    public String getNewAircraftCode() { return newAircraftCode; }
    public void setNewAircraftCode(String newAircraftCode) { this.newAircraftCode = newAircraftCode; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
