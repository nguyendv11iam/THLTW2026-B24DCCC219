import { Alert, Avatar, Button, Card, Input, InputNumber, Modal, Rate, Select, Space, Table, Tabs } from 'antd';
import { useState } from 'react';
import Chart from 'react-apexcharts';

const { TabPane } = Tabs;
const TYPES = ['Biển', 'Núi', 'Thành phố'];

type D = { id: number; name: string; type: string; location: string; price: number; rating: number; image: string; desc: string; visitHours: number; food: number; transport: number; stay: number; travelTime: number };
type Day = { day: string; items: number[] };
type Plan = { id: number; createdAt: string; items: number[]; total: number; food: number; transport: number; stay: number };

const seed: D[] = [
	{ id: 1, name: 'Đà Nẵng', type: 'Biển', location: 'Miền Trung', price: 2500000, rating: 4.5, image: '/images/da-nang.jpg', desc: 'Biển đẹp, đồ ăn ngon', visitHours: 6, food: 500000, transport: 700000, stay: 1200000, travelTime: 2 },
	{ id: 2, name: 'Đà Lạt', type: 'Núi', location: 'Tây Nguyên', price: 1800000, rating: 4.2, image: '/images/da-lat.jpg', desc: 'Thành phố mộng mơ', visitHours: 5, food: 400000, transport: 500000, stay: 900000, travelTime: 3 },
	{ id: 3, name: 'Hà Nội', type: 'Thành phố', location: 'Miền Bắc', price: 2200000, rating: 4.0, image: '/images/ha-noi.jpg', desc: 'Nhiều điểm văn hóa', visitHours: 4, food: 450000, transport: 600000, stay: 1000000, travelTime: 1.5 },
	{ id: 4, name: 'Phú Quốc', type: 'Biển', location: 'Miền Nam', price: 3000000, rating: 4.7, image: '/images/phu-quoc.jpg', desc: 'Biển đảo xanh', visitHours: 6, food: 600000, transport: 900000, stay: 1400000, travelTime: 2.5 },
];

const toBase64 = (f: File, cb: (u: string) => void) => { const r = new FileReader(); r.onload = () => cb(String(r.result)); r.readAsDataURL(f); return false; };
const emptyForm = (): D => ({ id: 0, name: '', type: TYPES[0], location: '', price: 0, rating: 0, image: '', desc: '', visitHours: 0, food: 0, transport: 0, stay: 0, travelTime: 0 });

const KeHoachDuLich = () => {
	const [dest, setDest] = useState<D[]>(seed);
	const [f, setF] = useState({ type: '', minPrice: undefined as number | undefined, maxPrice: undefined as number | undefined, minRate: 0, sort: '' });
	const [days, setDays] = useState<Day[]>([{ day: 'Ngày 1', items: [] }]);
	const [budget, setBudget] = useState(5000000);
	const [plans, setPlans] = useState<Plan[]>([]);
	const [adminOpen, setAdminOpen] = useState(false);
	const [form, setForm] = useState<D>(emptyForm());

	const get = (id: number) => dest.find((d) => d.id === id);
	const list = (() => {
		let arr = [...dest];
		if (f.type) arr = arr.filter((d) => d.type === f.type);
		if (f.minPrice != null) arr = arr.filter((d) => d.price >= f.minPrice!);
		if (f.maxPrice != null) arr = arr.filter((d) => d.price <= f.maxPrice!);
		if (f.minRate) arr = arr.filter((d) => d.rating >= f.minRate);
		if (f.sort === 'price-asc') arr.sort((a, b) => a.price - b.price);
		if (f.sort === 'price-desc') arr.sort((a, b) => b.price - a.price);
		if (f.sort === 'rate-desc') arr.sort((a, b) => b.rating - a.rating);
		return arr;
	})();

	const addDay = () => setDays([...days, { day: `Ngày ${days.length + 1}`, items: [] }]);
	const addToDay = (i: number, id: number) => setDays(days.map((d, idx) => (idx === i ? { ...d, items: [...d.items, id] } : d)));
	const removeItem = (i: number, idx: number) => setDays(days.map((d, di) => (di === i ? { ...d, items: d.items.filter((_, j) => j !== idx) } : d)));
	const moveItem = (i: number, idx: number, dir: number) => setDays(days.map((d, di) => {
		if (di !== i) return d; const items = [...d.items]; const j = idx + dir; if (j < 0 || j >= items.length) return d; [items[idx], items[j]] = [items[j], items[idx]]; return { ...d, items };
	}));

	const totals = days.reduce((acc, d) => {
		d.items.forEach((id) => { const x = get(id); if (!x) return; acc.total += x.price + x.food + x.transport + x.stay; acc.food += x.food; acc.transport += x.transport; acc.stay += x.stay; acc.time += x.travelTime; });
		return acc;
	}, { total: 0, food: 0, transport: 0, stay: 0, time: 0 });

	const savePlan = () => {
		const items = days.flatMap((d) => d.items);
		setPlans([{ id: Date.now(), createdAt: new Date().toISOString().slice(0, 10), items, total: totals.total, food: totals.food, transport: totals.transport, stay: totals.stay }, ...plans]);
	};

	const openAdmin = (d?: D) => { setForm(d ? { ...d } : emptyForm()); setAdminOpen(true); };
	const saveDest = () => { const id = form.id || Date.now(); setDest(form.id ? dest.map((d) => (d.id === id ? { ...form, id } : d)) : [...dest, { ...form, id }]); setAdminOpen(false); };

	const byMonth = plans.reduce<Record<string, number>>((m, p) => { const key = p.createdAt.slice(0, 7); m[key] = (m[key] || 0) + 1; return m; }, {});
	const popular = dest.map((d) => ({ name: d.name, count: plans.reduce((s, p) => s + p.items.filter((x) => x === d.id).length, 0) })).sort((a, b) => b.count - a.count).slice(0, 3);
	const revenue = plans.reduce((s, p) => s + p.total, 0);
	const cate = plans.reduce((a, p) => ({ food: a.food + p.food, transport: a.transport + p.transport, stay: a.stay + p.stay }), { food: 0, transport: 0, stay: 0 });

	return (
		<>
		<Tabs defaultActiveKey="home">
			<TabPane tab="Khám phá" key="home">
				<Space wrap style={{ marginBottom: 12 }}>
					<Select placeholder="Loại" value={f.type || undefined} onChange={(v) => setF({ ...f, type: v || '' })} allowClear style={{ width: 150 }} options={TYPES.map((t) => ({ value: t, label: t }))} />
					<InputNumber placeholder="Giá từ" value={f.minPrice} onChange={(v) => setF({ ...f, minPrice: v as number })} />
					<InputNumber placeholder="Giá đến" value={f.maxPrice} onChange={(v) => setF({ ...f, maxPrice: v as number })} />
					<Select placeholder="Đánh giá" value={f.minRate || undefined} onChange={(v) => setF({ ...f, minRate: v || 0 })} allowClear style={{ width: 150 }} options={[1, 2, 3, 4, 5].map((r) => ({ value: r, label: `>= ${r}` }))} />
					<Select placeholder="Sắp xếp" value={f.sort || undefined} onChange={(v) => setF({ ...f, sort: v || '' })} allowClear style={{ width: 170 }} options={[{ value: 'price-asc', label: 'Giá tăng dần' }, { value: 'price-desc', label: 'Giá giảm dần' }, { value: 'rate-desc', label: 'Đánh giá cao' }]} />
				</Space>
				<Space wrap>
					{list.map((d) => (
						<Card key={d.id} style={{ width: 260 }} cover={d.image ? <img src={d.image} alt={d.name} style={{ height: 150, objectFit: 'cover' }} /> : <div style={{ height: 150, background: '#f0f0f0' }} />}>
							<Card.Meta title={d.name} description={`${d.location} • ${d.type}`} />
							<div>Giá: {d.price.toLocaleString()}</div>
							<Rate disabled allowHalf value={d.rating} />
							<div>Tham quan: {d.visitHours}h</div>
						</Card>
					))}
				</Space>
			</TabPane>

			<TabPane tab="Lịch trình" key="plan">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Button onClick={addDay}>Thêm ngày</Button>
					{days.map((d, i) => (
						<Card key={i} title={d.day} size="small">
							<Select placeholder="Chọn điểm" style={{ width: 220 }} onChange={(v) => addToDay(i, v)} options={dest.map((x) => ({ value: x.id, label: x.name }))} />
							{d.items.map((id, idx) => {
								const x = get(id); if (!x) return null;
								return <Space key={idx} style={{ display: 'flex', marginTop: 8 }}><span>{x.name}</span><a onClick={() => moveItem(i, idx, -1)}>▲</a><a onClick={() => moveItem(i, idx, 1)}>▼</a><a onClick={() => removeItem(i, idx)}>Xóa</a></Space>;
							})}
						</Card>
					))}
					<Card size="small"><div>Tổng ngân sách: {totals.total.toLocaleString()}</div><div>Tổng thời gian di chuyển: {totals.time}h</div><Button type="primary" onClick={savePlan}>Lưu lịch trình</Button></Card>
				</Space>
			</TabPane>

			<TabPane tab="Ngân sách" key="budget">
				<Space direction="vertical" style={{ width: '100%' }}>
					<InputNumber value={budget} onChange={(v) => setBudget(Number(v) || 0)} addonBefore="Ngân sách" />
					{totals.total > budget && <Alert type="warning" message="Vượt ngân sách" description={`Tổng: ${totals.total.toLocaleString()}`} />}
					<Chart type="donut" height={280} series={[totals.food, totals.transport, totals.stay]} options={{ labels: ['Ăn uống', 'Di chuyển', 'Lưu trú'] }} />
				</Space>
			</TabPane>

			<TabPane tab="Admin" key="admin">
				<Space direction="vertical" style={{ width: '100%' }}>
					<Button type="primary" onClick={() => openAdmin()}>Thêm điểm đến</Button>
					<Table rowKey="id" dataSource={dest} pagination={{ pageSize: 5 }} columns={[
						{ title: 'Ảnh', dataIndex: 'image', render: (v, r) => <Avatar src={v}>{r.name[0]}</Avatar> },
						{ title: 'Tên', dataIndex: 'name' }, { title: 'Loại', dataIndex: 'type' }, { title: 'Giá', dataIndex: 'price', render: (v) => v.toLocaleString() }, { title: 'Rating', dataIndex: 'rating' },
						{ title: 'Thao tác', render: (_, r) => (<Space><a onClick={() => openAdmin(r)}>Sửa</a><a onClick={() => setDest(dest.filter((d) => d.id !== r.id))}>Xóa</a></Space>) },
					]} />
					<Card size="small" title="Thống kê">
						<div>Số lịch trình: {plans.length}</div>
						<div>Doanh thu: {revenue.toLocaleString()}</div>
						<div>Chi theo hạng mục: Ăn {cate.food.toLocaleString()} - Di chuyển {cate.transport.toLocaleString()} - Lưu trú {cate.stay.toLocaleString()}</div>
						<div>Phổ biến: {popular.map((p) => `${p.name}(${p.count})`).join(', ') || 'Chưa có'}</div>
						<Chart type="bar" height={220} series={[{ name: 'Lịch trình', data: Object.values(byMonth) }]} options={{ xaxis: { categories: Object.keys(byMonth) } }} />
					</Card>
				</Space>
			</TabPane>
		</Tabs>

		<Modal visible={adminOpen} title={form.id ? 'Sửa điểm đến' : 'Thêm điểm đến'} onOk={saveDest} onCancel={() => setAdminOpen(false)}>
			<Space direction="vertical" style={{ width: '100%' }}>
				<Input placeholder="Tên" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
				<Select value={form.type} onChange={(v) => setForm({ ...form, type: v })} options={TYPES.map((t) => ({ value: t, label: t }))} />
				<Input placeholder="Khu vực" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
				<InputNumber placeholder="Giá" value={form.price} onChange={(v) => setForm({ ...form, price: Number(v) || 0 })} />
				<InputNumber placeholder="Rating" value={form.rating} onChange={(v) => setForm({ ...form, rating: Number(v) || 0 })} />
				<InputNumber placeholder="Tham quan (h)" value={form.visitHours} onChange={(v) => setForm({ ...form, visitHours: Number(v) || 0 })} />
				<InputNumber placeholder="Ăn uống" value={form.food} onChange={(v) => setForm({ ...form, food: Number(v) || 0 })} />
				<InputNumber placeholder="Di chuyển" value={form.transport} onChange={(v) => setForm({ ...form, transport: Number(v) || 0 })} />
				<InputNumber placeholder="Lưu trú" value={form.stay} onChange={(v) => setForm({ ...form, stay: Number(v) || 0 })} />
				<InputNumber placeholder="TG di chuyển (h)" value={form.travelTime} onChange={(v) => setForm({ ...form, travelTime: Number(v) || 0 })} />
				<Input.TextArea rows={2} placeholder="Mô tả" value={form.desc} onChange={(e) => setForm({ ...form, desc: e.target.value })} />
				<Input type="file" onChange={(e) => e.target.files && toBase64(e.target.files[0], (url) => setForm({ ...form, image: url }))} />
			</Space>
		</Modal>
		</>
	);
};

export default KeHoachDuLich;
