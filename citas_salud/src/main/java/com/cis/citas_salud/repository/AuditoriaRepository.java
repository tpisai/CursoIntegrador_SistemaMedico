package com.cis.citas_salud.repository;

import com.cis.citas_salud.entity.Auditoria;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface AuditoriaRepository extends JpaRepository<Auditoria, Long> {

    Optional<Auditoria> findFirstByAccionAndEntidadAndIdRegistroAndResultadoOrderByFechaDesc(
            String accion, String entidad, Integer idRegistro, String resultado);

    /** [idRegistro, fecha de la última] de una acción exitosa sobre varios registros, entre dos momentos. */
    @Query("""
            select a.idRegistro, max(a.fecha) from Auditoria a
            where a.accion = :accion and a.entidad = :entidad and a.resultado = 'EXITOSO'
              and a.idRegistro in :ids and a.fecha >= :desde and a.fecha < :hasta
            group by a.idRegistro
            """)
    List<Object[]> ultimasEntre(@Param("accion") String accion, @Param("entidad") String entidad,
                                @Param("ids") Collection<Integer> ids,
                                @Param("desde") LocalDateTime desde, @Param("hasta") LocalDateTime hasta);
}
