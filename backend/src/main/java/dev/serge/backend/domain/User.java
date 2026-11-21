package dev.serge.backend.domain;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Getter 
@Setter
@Builder 
@NoArgsConstructor 
@AllArgsConstructor 
@Table(name = "users")
public class User {
    @Id
    @GeneratedValue(strategy=GenerationType.UUID)
    private UUID id;
    
    @Column(nullable = false, unique=true)
    private String email;

    @Column(name = "password_hash",nullable = false)
    private String passwordHash;
    
    @Column(name = "display_name",nullable = false, length = 100)
    private String displayName;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public String getEmail() {
        throw new UnsupportedOperationException("Not supported yet.");
    }

    public String getPasswordHash() {
        throw new UnsupportedOperationException("Not supported yet.");
    }

    public UUID getId() {
        return id;
    }

    public String getDisplayName() {
        throw new UnsupportedOperationException("Not supported yet.");
    }
}
