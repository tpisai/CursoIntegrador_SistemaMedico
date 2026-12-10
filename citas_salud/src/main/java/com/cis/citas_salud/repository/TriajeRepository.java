package com.cis.citas_salud.repository;

import com.cis.citas_salud.entity.Triaje;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TriajeRepository extends JpaRepository<Triaje, Integer> {
    Optional<Triaje>
    findFirstByHistoriaClinica_IdHistoriaAndFechaTriajeLessThanEqualOrderByFechaTriajeDesc(
            Integer idHistoria,
            LocalDateTime fechaAtencion
    );

    /** Todos los triajes del paciente, del más reciente al más antiguo. */
    List<Triaje> findByHistoriaClinica_IdHistoriaOrderByFechaTriajeDescIdTriajeDesc(Integer idHistoria);

    /** [idPaciente, hora del último triaje] de varios pacientes, entre dos momentos. */
    @Query("""
            select h.paciente.idPaciente, max(t.fechaTriaje) from Triaje t join t.historiaClinica h
            where h.paciente.idPaciente in :pacientes and t.fechaTriaje >= :desde and t.fechaTriaje < :hasta
            group by h.paciente.idPaciente
            """)
    List<Object[]> ultimosPorPaciente(@Param("pacientes") Collection<Integer> idsPaciente,
                                      @Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);
}
