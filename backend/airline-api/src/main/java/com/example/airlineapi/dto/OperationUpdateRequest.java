package com.example.airlineapi.dto;

// Body của PATCH/POST /v1/admin/flights/{flightNumber}/operation?date=YYYY-MM-DD
public class OperationUpdateRequest {
    private String operationPhase;   // SCHEDULED | REFUELING | BOARDING | PREPARING_TAKEOFF | DEPARTING | IN_FLIGHT | LANDED
    private String gate;             // tùy chọn: đổi cổng khởi hành (VD: G04)
    private String note;             // tùy chọn: ghi chú khai thác

    public String getOperationPhase() { return operationPhase; }
    public void setOperationPhase(String operationPhase) { this.operationPhase = operationPhase; }

    public String getGate() { return gate; }
    public void setGate(String gate) { this.gate = gate; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
