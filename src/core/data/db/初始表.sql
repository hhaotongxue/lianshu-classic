create table alembic_version
(
    version_num VARCHAR(32) not null
        constraint alembic_version_pkc
            primary key
);

create table check_in
(
    id             VARCHAR(32)  not null
        primary key,
    template_key   VARCHAR(50),
    cultivate_type VARCHAR(20),
    title          VARCHAR(200) not null,
    content        TEXT,
    check_in_type  VARCHAR(20)  not null,
    numbers        VARCHAR(200),
    tags           VARCHAR(500),
    begin_time     DATETIME,
    end_time       DATETIME,
    status         VARCHAR(20)  not null,
    deleted        INTEGER      not null,
    delete_time    DATETIME,
    create_time    DATETIME     not null,
    update_time    DATETIME     not null,
    content_json   JSON
);

create table check_in_daily
(
    id             VARCHAR(32) not null
        primary key,
    check_in_id    VARCHAR(32) not null,
    check_in_type  VARCHAR(20) not null,
    cultivate_type VARCHAR(20),
    content        TEXT,
    content_json   TEXT,
    document_id    VARCHAR(32),
    done           INTEGER     not null,
    date           DATETIME    not null,
    enabled        VARCHAR(20) not null,
    deleted        BOOLEAN     not null,
    delete_time    DATETIME,
    create_time    DATETIME    not null,
    update_time    DATETIME    not null
);

create table document
(
    id                VARCHAR(32)  not null
        primary key,
    knowledge_base_id VARCHAR(32)  not null,
    parent_id         VARCHAR(32),
    title             VARCHAR(200) not null,
    content           TEXT,
    content_json      TEXT,
    summary           TEXT,
    word_count        INTEGER      not null,
    document_status   VARCHAR(20)  not null,
    sort              INTEGER      not null,
    inherit_parent    INTEGER      not null,
    deleted           INTEGER      not null,
    delete_time       DATETIME,
    create_time       DATETIME     not null,
    update_time       DATETIME     not null
);

create table flash
(
    id             VARCHAR(32)
        primary key,
    cultivate_type VARCHAR(20),
    title          VARCHAR(200),
    content        TEXT,
    content_json   TEXT,
    sort           INTEGER default 0 not null,
    done           INTEGER default 0 not null,
    done_date      DATETIME,
    pinned         INTEGER default 0 not null,
    pinned_time    DATETIME,
    priority       INTEGER default 0 not null,
    plan_id        VARCHAR(32),
    deleted        INTEGER default 0 not null,
    delete_time    DATETIME,
    create_time    DATETIME          not null,
    update_time    DATETIME          not null
);

create table knowledge_base
(
    id             VARCHAR(32)
        primary key,
    cultivate_type VARCHAR(20),
    name           VARCHAR(200)                 not null,
    description    TEXT,
    cover          VARCHAR(500),
    knowledge_base_status    VARCHAR(20) default 'IN_PROGRESS' not null,
    sort           INTEGER     default 0        not null,
    frequent       INTEGER     default 0        not null,
    create_time    DATETIME                     not null,
    update_time    DATETIME                     not null,
    deleted        INTEGER     default 0        not null,
    delete_time    DATETIME
);

create table plan
(
    id             VARCHAR(32)  not null
        primary key,
    cultivate_type VARCHAR(20),
    title          VARCHAR(200) not null,
    content        TEXT,
    content_json   TEXT,
    done           BOOLEAN      not null,
    sort           INTEGER      not null,
    status         VARCHAR(20)  not null,
    begin_time     DATETIME,
    end_time       DATETIME,
    deleted        INTEGER      not null,
    delete_time    DATETIME,
    create_time    DATETIME     not null,
    update_time    DATETIME     not null
);

create table module_setting
(
    id              VARCHAR(32)                        not null comment '主键ID'
        primary key,
    module_category VARCHAR(50)                        not null comment '模块分类：public_profile(对外主页), sidebar_menu(侧边栏菜单), homepage_content(主页内容)',
    module_type     VARCHAR(50)                        not null comment '模块类型：knowledge_base(知识库), document(文档), flash(闪念), checkin(打卡), book(读书), trajectory(修炼轨迹), plan(计划) 等',
    is_visible      INTEGER  default 1                 not null comment '是否显示：0=隐藏，1=显示',
    sort            INTEGER  default 0                 not null comment '排序顺序，数字越小越靠前',
    deleted         INTEGER  default 0                 not null comment '是否删除：0=未删除，1=已删除',
    delete_time     DATETIME                           null comment '删除时间',
    create_time     DATETIME default CURRENT_TIMESTAMP not null comment '创建时间',
    update_time     DATETIME default CURRENT_TIMESTAMP not null comment '更新时间'
);

create table resource_audience_group
(
    id            VARCHAR(32)                        not null
        primary key,
    resource_type VARCHAR(50)                        not null,
    resource_id   VARCHAR(32)                        not null,
    group_type    VARCHAR(20)                        not null,
    group_value   VARCHAR(100),
    recommend     INTEGER  default '0'               not null,
    create_time   DATETIME default CURRENT_TIMESTAMP not null
);

create table sqlite_master
(
    type     TEXT,
    name     TEXT,
    tbl_name TEXT,
    rootpage INT,
    sql      TEXT
);

create table tag
(
    id          VARCHAR(32) not null
        primary key,
    name        VARCHAR(50) not null,
    color       VARCHAR(20),
    tag_type    VARCHAR(20),
    sort        INTEGER     not null,
    description TEXT,
    deleted     BOOLEAN     not null,
    delete_time DATETIME,
    create_time DATETIME    not null,
    update_time DATETIME    not null
);

create table tag_relation
(
    id            VARCHAR(32) not null
        primary key,
    tag_id        VARCHAR(32) not null,
    relation_type VARCHAR(50) not null,
    relation_id   VARCHAR(64) not null,
    create_time   DATETIME    not null,
    deleted       INTEGER     default 0 not null,
    delete_time   DATETIME
);

create table wechat_theme
(
    id          VARCHAR(32)                        not null
        primary key,
    code        VARCHAR(100)                       not null,
    name        VARCHAR(100)                       not null,
    css         TEXT,
    is_default  INTEGER  default '0'               not null,
    create_time DATETIME default CURRENT_TIMESTAMP not null,
    update_time DATETIME default CURRENT_TIMESTAMP not null
);

