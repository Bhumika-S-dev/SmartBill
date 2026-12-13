package com.smartbill.controller;

import com.smartbill.dto.ApiResponse;
import com.smartbill.model.Settings;
import com.smartbill.service.SettingsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/settings")
public class SettingsController {

    private final SettingsService settingsService;

    public SettingsController(SettingsService settingsService) {
        this.settingsService = settingsService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Settings>> getSettings() {
        return ResponseEntity.ok(ApiResponse.success("Store settings fetched", settingsService.getSettings()));
    }

    @GetMapping("/public")
    public ResponseEntity<ApiResponse<Settings>> getPublicSettings() {
        return ResponseEntity.ok(ApiResponse.success("Store public settings fetched", settingsService.getSettings()));
    }

    @PutMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Settings>> updateSettings(@RequestBody Settings updatedSettings) {
        Settings settings = settingsService.updateSettings(updatedSettings);
        return ResponseEntity.ok(ApiResponse.success("Settings updated successfully", settings));
    }
}
