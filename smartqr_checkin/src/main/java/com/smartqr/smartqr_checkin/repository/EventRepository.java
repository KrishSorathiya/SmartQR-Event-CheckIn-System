package com.smartqr.smartqr_checkin.repository;

import com.smartqr.smartqr_checkin.Entity.Event;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EventRepository extends JpaRepository<Event, Long> {

    List<Event> findByOrganizerId(Long organizerId);

    Optional<Event> findByIdAndOrganizerId(Long id, Long organizerId);
}
