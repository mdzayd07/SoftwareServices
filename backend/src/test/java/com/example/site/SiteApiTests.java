package com.example.site;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.httpBasic;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.example.site.admin.AdminController;
import com.example.site.content.PublicContentController;
import com.example.site.health.HealthController;
import com.example.site.leads.LeadController;
import com.example.site.security.ApiSecurityConfig;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(controllers = {
        HealthController.class,
        PublicContentController.class,
        LeadController.class,
        AdminController.class
})
@Import(ApiSecurityConfig.class)
@TestPropertySource(properties = {
        "app.admin.email=admin@test.local",
        "app.admin.password=StrongTestPass123!",
        "app.cors.allowed-origins=http://localhost:4200",
        "app.leads.notify-to=",
        "spring.mail.from=",
        "app.leads.retention-days=90"
})
class SiteApiTests {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JdbcTemplate jdbcTemplate;

    @MockitoBean
    private JavaMailSender mailSender;

    @BeforeEach
    void resetMocks() {
        reset(jdbcTemplate);
    }

    @Test
    void healthLiveAndReadyReturnExpectedStatus() throws Exception {
        mockMvc.perform(get("/health/live"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        when(jdbcTemplate.queryForObject("SELECT 1", Integer.class)).thenReturn(1);
        mockMvc.perform(get("/health/ready"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"));

        when(jdbcTemplate.queryForObject("SELECT 1", Integer.class)).thenThrow(new RuntimeException("DB down"));
        mockMvc.perform(get("/health/ready"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.status").value("DOWN"));
    }

    @Test
    void leadSubmissionValidatesHoneypotAndRateLimitsPerClientIp() throws Exception {
        String validLeadJson = """
                {
                  "name": "Asha Rao",
                  "email": "asha@example.com",
                  "phone": "+91 9876543210",
                  "organization": "Asha Foods",
                  "projectType": "saas_product",
                  "message": "Need a SaaS portal",
                  "timeline": "Standard",
                  "budgetRange": "150k_to_400k",
                  "consentToContact": true,
                  "sourcePath": "/contact",
                  "website": ""
                }
                """;

        // Invalid payload missing consent/email
        mockMvc.perform(post("/api/v1/leads")
                        .header("X-Real-IP", "10.0.0.10")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"A\",\"email\":\"bad\",\"projectType\":\"\",\"message\":\"hi\"}"))
                .andExpect(status().isBadRequest());

        // Honeypot silently succeeds without writing to DB
        mockMvc.perform(post("/api/v1/leads")
                        .header("X-Real-IP", "10.0.0.11")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validLeadJson.replace("\"website\": \"\"", "\"website\": \"https://spam.invalid\"")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").exists());
        verifyNoInteractions(jdbcTemplate);

        // Five valid submissions from 10.0.0.20 succeed, 6th returns 429
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/v1/leads")
                            .header("X-Real-IP", "10.0.0.20")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(validLeadJson))
                    .andExpect(status().isOk());
        }
        mockMvc.perform(post("/api/v1/leads")
                        .header("X-Real-IP", "10.0.0.20")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validLeadJson))
                .andExpect(status().isTooManyRequests());

        // Different proxied client IP is not blocked
        mockMvc.perform(post("/api/v1/leads")
                        .header("X-Real-IP", "10.0.0.21")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validLeadJson))
                .andExpect(status().isOk());
    }

    @Test
    void adminEndpointsRequireAuthAndAllowClearingOptionalSetting() throws Exception {
        mockMvc.perform(get("/api/v1/admin/leads"))
                .andExpect(status().isUnauthorized());

        when(jdbcTemplate.queryForList(anyString(), eq(25), eq(0))).thenReturn(List.of());
        mockMvc.perform(get("/api/v1/admin/leads")
                        .with(httpBasic("admin@test.local", "StrongTestPass123!")))
                .andExpect(status().isOk());

        // Blank optional responseExpectation deletes setting cleanly
        mockMvc.perform(put("/api/v1/admin/site-settings/contact.responseExpectation")
                        .with(httpBasic("admin@test.local", "StrongTestPass123!"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"value\":\"\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.key").value("contact.responseExpectation"));
        verify(jdbcTemplate).update("DELETE FROM site_setting WHERE setting_key=?", "contact.responseExpectation");

        // Blank required setting fails validation
        mockMvc.perform(put("/api/v1/admin/site-settings/site.name")
                        .with(httpBasic("admin@test.local", "StrongTestPass123!"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"value\":\"  \"}"))
                .andExpect(status().isBadRequest());
    }
}
