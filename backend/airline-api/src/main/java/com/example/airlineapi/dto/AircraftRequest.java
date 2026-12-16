package com.example.airlineapi.dto;

public class AircraftRequest {
    private String code;
    private String aircraftType;
    private String homeBase;
    private Integer businessSeats;
    private Integer economySeats;
    private String status;
    private String note;

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getAircraftType() { return aircraftType; }
    public void setAircraftType(String aircraftType) { this.aircraftType = aircraftType; }

    public String getHomeBase() { return homeBase; }
    public void setHomeBase(String homeBase) { this.homeBase = homeBase; }

    public Integer getBusinessSeats() { return businessSeats; }
    public void setBusinessSeats(Integer businessSeats) { this.businessSeats = businessSeats; }

    public Integer getEconomySeats() { return economySeats; }
    public void setEconomySeats(Integer economySeats) { this.economySeats = economySeats; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
