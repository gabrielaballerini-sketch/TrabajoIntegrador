import { Notificacion } from "../models/Notificacion.js";

export const mostrarNotificaciones = async (req, res) => {
  try {
    const usuarioId = req.session.usuario.id;

    const notificaciones = await Notificacion.findAll({
      where: {
        usuario_id: usuarioId,
      },
      order: [["createdAt", "DESC"]],
    });

    res.render("notificaciones", {
      notificaciones,
    });
  } catch (error) {
    console.error("Error al cargar notificaciones:", error);

    res.status(500).send("Error al cargar las notificaciones");
  }
};

export const marcarLeida = async (req, res) => {
  try {
    const usuarioId = req.session.usuario.id;
    const { id } = req.params;

    const notificacion = await Notificacion.findOne({
      where: {
        id,
        usuario_id: usuarioId,
      },
    });

    if (!notificacion) {
      return res.status(404).send("Notificación no encontrada");
    }

    if (!notificacion.leida) {
      await notificacion.update({
        leida: true,
        fecha_lectura: new Date(),
      });
    }

    res.redirect("/notificaciones");
  } catch (error) {
    console.error("Error al marcar notificación:", error);

    res.status(500).send("Error al marcar la notificación");
  }

  
};

export const crearNotificacion = async (
  usuarioId,
  actorId,
  tipo,
  texto
) => {
  if (String(usuarioId) === String(actorId)) {
    return;
  }

  await Notificacion.create({
    usuario_id: usuarioId,
    actor_id: actorId,
    tipo,
    texto,
    leida: false,
  });
};