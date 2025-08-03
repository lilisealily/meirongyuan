-- 创建预约表
CREATE TABLE IF NOT EXISTS appointments (
    id BIGSERIAL PRIMARY KEY,
    customer_name VARCHAR(100) NOT NULL,
    customer_phone VARCHAR(20) NOT NULL,
    service_type VARCHAR(100) NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time TIME NOT NULL,
    beautician VARCHAR(100),
    notes TEXT,
    status VARCHAR(20) DEFAULT '待确认',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_appointments_phone ON appointments(customer_phone);
CREATE INDEX IF NOT EXISTS idx_appointments_date ON appointments(appointment_date);
CREATE INDEX IF NOT EXISTS idx_appointments_status ON appointments(status);
CREATE INDEX IF NOT EXISTS idx_appointments_created_at ON appointments(created_at);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_appointments_updated_at 
    BEFORE UPDATE ON appointments 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- 启用行级安全策略 (RLS)
ALTER TABLE appointments ENABLE ROW LEVEL SECURITY;

-- 创建策略：允许所有用户查看和插入预约
CREATE POLICY "允许查看预约" ON appointments FOR SELECT USING (true);
CREATE POLICY "允许创建预约" ON appointments FOR INSERT WITH CHECK (true);
CREATE POLICY "允许更新预约" ON appointments FOR UPDATE USING (true);

-- 插入一些示例数据（可选）
INSERT INTO appointments (customer_name, customer_phone, service_type, appointment_date, appointment_time, beautician, notes, status) VALUES
('张小美', '13800138001', '面部护理', '2024-12-20', '10:00', '小雅', '敏感肌肤，请使用温和产品', '待确认'),
('李丽丽', '13800138002', '美甲美睫', '2024-12-20', '14:00', '小美', '想要法式美甲', '已确认'),
('王美美', '13800138003', '身体护理', '2024-12-21', '15:00', '小丽', '', '已完成'),
('陈雅雅', '13800138004', '皮肤管理', '2024-12-22', '11:00', '小雅', '痘痘肌，需要深层清洁', '待确认');