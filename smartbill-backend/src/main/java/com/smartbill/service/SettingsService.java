package com.smartbill.service;

import com.smartbill.model.Settings;
import com.smartbill.repository.SettingsRepository;
import org.springframework.stereotype.Service;

@Service
public class SettingsService {

    private final SettingsRepository settingsRepository;

    public SettingsService(SettingsRepository settingsRepository) {
        this.settingsRepository = settingsRepository;
    }

    public Settings getSettings() {
        return settingsRepository.findAll().stream().findFirst().orElseGet(() -> {
            Settings settings = new Settings();
            return settingsRepository.save(settings);
        });
    }

    public Settings updateSettings(Settings updated) {
        Settings current = getSettings();

        current.setShopName(updated.getShopName());
        current.setAddress(updated.getAddress());
        current.setPhone(updated.getPhone());
        current.setEmail(updated.getEmail());
        current.setGstin(updated.getGstin());
        current.setShopState(updated.getShopState());
        current.setInvoicePrefix(updated.getInvoicePrefix());
        current.setCurrency(updated.getCurrency());
        current.setInterStateDefault(updated.isInterStateDefault());
        current.setLowStockThreshold(updated.getLowStockThreshold());
        current.setInvoiceFooter(updated.getInvoiceFooter());
        if (updated.getLogoUrl() != null) {
            current.setLogoUrl(updated.getLogoUrl());
        }

        return settingsRepository.save(current);
    }
}
