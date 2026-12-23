-- 0002_enums.sql
-- Catálogos cerrados (enums). Ver docs/02 §6.2 y docs/01 §6.

create type crime_type as enum (
  'robo_persona',
  'arrebato_motochorro',
  'vehiculo',
  'domicilio',
  'comercio',
  'otro'
);

create type stolen_item as enum (
  'celular',
  'dinero_billetera',
  'moto',
  'bicicleta',
  'mochila_bolso',
  'autopartes',
  'otro'
);

create type modus as enum (
  'arrebato_moto',
  'a_pie',
  'forzaron_acceso',
  'descuido',
  'entro_comercio',
  'otro'
);

create type place_type as enum (
  'via_publica',
  'vehiculo_estacionado',
  'domicilio',
  'comercio',
  'transporte_publico',
  'plaza_parque'
);

create type offenders_count as enum (
  '1',
  '2',
  '3_o_mas',
  'no_sabe'
);

create type violence_level as enum (
  'sin_violencia',
  'con_violencia',
  'con_arma'
);

create type time_band as enum (
  'manana',
  'tarde',
  'noche'
);

create type denounced_status as enum (
  'si',
  'no',
  'en_tramite'
);

create type report_source as enum (
  'citizen',
  'press'
);

create type report_status as enum (
  'visible',
  'pending',
  'hidden',
  'deleted'
);

create type vote_kind as enum (
  'confirm',
  'flag'
);

create type takedown_reason as enum (
  'datos_incorrectos',
  'ubicacion_afecta_vivienda',
  'soy_titular_comercio',
  'otro'
);

create type takedown_status as enum (
  'open',
  'accepted',
  'rejected'
);
